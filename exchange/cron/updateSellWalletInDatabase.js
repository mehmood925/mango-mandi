// IMPORT FILES
const socketKeys = require("../enums/socketKeys");
const redisKeys = require("../enums/redisKeysEnum")
const walletUpdate = require("../model/walletmodel");
const redisQueries = require("../utils/redisQueries");
const responseCode = require("../enums/ResponseCodesEnum");
const responseMessage = require("../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const cron = require("node-cron");


// THIS FUNCTION USES CRON TO SAVE THE BUY ORDER WALLET DATA IN MONGODB FROM REDIS
module.exports = {
    updateSellWalletInDatabase: () => {
        let flag = true,
            fetchedWalletQueryList, lastQueryListLength, newWalletQueries
        let newWalletQueriesDocumentList, userIds, document, queryDocument

        cron.schedule("*/2 * * * * *", async function () {
            try {
                // GETS THE ARRAY FROM REDIS LIST
                fetchedWalletQueryList = await redisQueries.getDataCron(redisKeys.sellwalletBalance);
                // GETS THE LAST SYNCHRONIZED LENGTH OF REDIS LIST
                lastQueryListLength = await redisQueries.getScore(redisKeys.cronsellBalance, redisKeys.cronsellBalance);
                if (lastQueryListLength == null)
                    // IF LAST SYNCHRONIZED LENGTH NOT AVAILABLE, THEN ADDS THE CURRENT REDIS LIST LENGTH TO A REDIS SORTED SET AND LENGTH AS ITS SCORE 
                    redisQueries.addData(redisKeys.cronsellBalance, fetchedWalletQueryList.length, redisKeys.cronsellBalance);
                if (flag == true) {
                    // TURN THE FLAG TO FALSE TO PREVENT CRON JOB BEFORE CURRENT CRON JOB COMPLETES
                    flag = false
                    // IF LAST SYNC LENGTH IS LESS THAN FETCHED REDIS LIST LENGTH, MEANS I THAT IF LIST HAS BEEN UPDATED WITH MORE ENTRIES
                    if (Number(lastQueryListLength) < fetchedWalletQueryList.length) {
                        // IT SLICES THE NEW PART OF FETCHED ARRAY
                        newWalletQueries = fetchedWalletQueryList.slice(Number(lastQueryListLength));
                        // UPDATES THE LAST SYNC LENGTH SORTED SET WITH LATEST LENGTH AS SCORE
                        redisQueries.addData(redisKeys.cronsellBalance, fetchedWalletQueryList.length, redisKeys.cronsellBalance);
                        newWalletQueriesDocumentList = []
                        userIds = []
                        // SLICED ARRAY NEEDS TO BE PARSED INTO JSON TO SAVE IT IN MONGODB
                        newWalletQueries.forEach(element => {
                            document = JSON.parse(element)
                            // PUSHES THE PARSED DOCUMENT IDs INTO USER ID ARRAY
                            userIds.push(document.id)
                            queryDocument = document.query
                            // PUSHED THE PARSED DOC'S QUERY TO FINAL ARRAY
                            newWalletQueriesDocumentList.push(queryDocument)
                        })
                        //console.log("Started sellWallet")
                        // RUNS THE NEWLY ADDED QUERIES
                        await walletUpdate.bulkWrite(newWalletQueriesDocumentList);
                        //console.log("\t\tCompleted sellWallet")
                        // AFTER UPDATING THE MONGODB, EMITS EACH DOCUMENT TO WALLET UPDATE WHICH UPDATES THE WALLET BALANCES ON FRONT END FOR EACH PARTICULAR USER
                        userIds.forEach(element => {
                            //console.log("sell Wallet cron emit")
                            process.emit(socketKeys.walletUpdate, element)
                        })
                    }
                    // TURN THE FLAG TO TRUE TO START THE NEXT CRON JOB
                    flag = true
                }
            } catch (error) {
                console.log("ERROR LOG  =====================================================>  SELL_WALLET_CRON CATCH BLOCK")
                console.log("ERROR LOG  ====> ", error.message)
            }
        });
    }
}
