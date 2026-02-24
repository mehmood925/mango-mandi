// IMPORT FILES
const key = require("../enums/keyWordsEnum")
const Order = require("../model/ordermodel");
const redisKeys = require("../enums/redisKeysEnum")
const redisQueries = require("../utils/redisQueries");
const responseCode = require("../enums/ResponseCodesEnum");
const responseMessage = require("../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const cron = require("node-cron");
const {
    ObjectId
} = require("mongodb");


// THIS FUNCTION USES CRON TO SAVE THE ORDERS DATA IN MONGODB FROM REDIS
module.exports = {
    insertOrdersInDatabase: () => {
        let flag = true
        let orderList, fetchedOrders, lastOrderListLength, newOrders, orderPair
        let orderDocument, pairCheck, insertQuerty, filled_amountCheck, updateQuery, result

        cron.schedule("*/2 * * * * *", async function () {
            try {
                orderList = [];
                // GETS THE ARRAY FROM REDIS LIST
                fetchedOrders = await redisQueries.getDataCron(redisKeys.updateOrder);
                orderList = fetchedOrders;
                // GETS THE LAST SYNCHRONIZED LENGTH OF REDIS LIST
                lastOrderListLength = await redisQueries.getScore(redisKeys.cronupdateOrder, redisKeys.cronupdateOrder);
                if (lastOrderListLength == null)
                    // IF LAST SYNCHRONIZED LENGTH NOT AVAILABLE, THEN ADDS THE CURRENT REDIS LIST LENGTH TO A REDIS SORTED SET AND LENGTH AS ITS SCORE 
                    redisQueries.addData(redisKeys.cronupdateOrder, orderList.length, redisKeys.cronupdateOrder);
                if (flag == true) {
                    // TURN THE FLAG TO FALSE TO PREVENT CRON JOB BEFORE CURRENT CRON JOB COMPLETES
                    flag = false
                    // IF LAST SYNC LENGTH IS LESS THAN FETCHED REDIS LIST LENGTH, MEANS I THAT IF LIST HAS BEEN UPDATED WITH MORE ENTRIES
                    if (Number(lastOrderListLength) < orderList.length) {
                        // IT SLICES THE NEW PART OF FETCHED ARRAY
                        newOrders = orderList.slice(Number(lastOrderListLength));
                        // UPDATES THE LAST SYNC LENGTH SORTED SET WITH LATEST LENGTH AS SCORE
                        redisQueries.addData(redisKeys.cronupdateOrder, orderList.length, redisKeys.cronupdateOrder);
                        orderList = [];
                        orderPair = [];
                        // SLICED ARRAY NEEDS TO BE PARSED INTO JSON TO SAVE IT IN MONGODB
                        newOrders.forEach((element) => {
                            orderDocument = JSON.parse(element);
                            if (orderDocument.action == key.action_buy)
                                buyFlag = true;
                            else
                                sellFlag = true;
                            // CHECKS IF THE PAIR OF PARSED DOCUMENT IS IN PAIRCHECK ARRAY. IF NOT, THEN ADDS PAIR TO ARRAY.
                            pairCheck = orderPair.includes(orderDocument.pair);
                            if (pairCheck == false)
                                orderPair.unshift(orderDocument.pair);
                            // IF DOCUMENT SRARUS IS OPEN, THEN INSERT THE QUERY IN QUERY ARRAY
                            if (orderDocument.status == key.status_open) {
                                insertQuerty = {
                                    insertOne: {
                                        document: orderDocument,
                                    },
                                };
                                orderList.push(insertQuerty);
                            } else {
                                // IF DOCUMENT STATUS IS NOT OPEM, THEN SET THE FILLED AMOUNT WITH REQUIRED CALCULATIONS AND ADD THE QUERY TO QUERY ARRAY
                                filled_amountCheck = parseFloat(orderDocument.total_amount) - parseFloat(orderDocument.amount);
                                updateQuery = {
                                    updateOne: {
                                        filter: {
                                            _id: ObjectId(orderDocument._id)
                                        },
                                        update: {
                                            $set: {
                                                status: orderDocument.status,
                                                amount: orderDocument.amount,
                                                filled_amount: filled_amountCheck
                                            },
                                        },
                                    },
                                };
                                orderList.push(updateQuery);
                            }
                        });
                        //console.log("Started Order")
                        // BULKWRITE THE QUERY ARRAY IN MONGODB
                        result = await Order.bulkWrite(orderList)
                        if (result) {
                            // IF BULKWRITE SUCCESSFULLY COMPLETES, THEN EMITS TO FRONT END
                        //    console.log("order cron emit")
                            process.emit("market-info-emit");
                            process.emit("market-info-pair-emit", orderPair);
                        }
                        //console.log("\t\tCompleted Order")
                    }
                    // TURN THE FLAG TO TRUE TO START THE NEXT CRON JOB
                    flag = true
                }
            } catch (error) {
                console.log("ERROR LOG  =====================================================>  INSERT_ORDER_CRON CATCH BLOCK")
                console.log("ERROR LOG  ====> ", error.message)

            }
        })
    }
}
