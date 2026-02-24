// IMPORT FILES
const Trade = require("../model/trademodel");
const redisKeys = require("../enums/redisKeysEnum")
const redisQueries = require("../utils/redisQueries");
const responseCode = require("../enums/ResponseCodesEnum");
const responseMessage = require("../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const cron = require("node-cron");


// THIS FUNCTION USES CRON TO SAVE THE TRADES DATA IN MONGODB FROM REDIS
module.exports = {
    insertTradesInDatabase: () => {
        let flag = true
        let tradeList, FetchedTrades, lastTradeListLength, newTrades, tradePair, tradeDocument, tradePairCheck

        cron.schedule("*/2 * * * * *", async function () {
            try {
                tradeList = [];
                // GETS THE ARRAY FROM REDIS LIST
                FetchedTrades = await redisQueries.getDataCron(redisKeys.trades);
                tradeList = FetchedTrades;
                // GETS THE LAST SYNCHRONIZED LENGTH OF REDIS LIST
                lastTradeListLength = await redisQueries.getScore(redisKeys.cronTrade, redisKeys.cronTrade);
                if (lastTradeListLength == null)
                    // IF LAST SYNCHRONIZED LENGTH NOT AVAILABLE, THEN ADDS THE CURRENT REDIS LIST LENGTH TO A REDIS SORTED SET AND LENGTH AS ITS SCORE 
                    redisQueries.addData(redisKeys.cronTrade, tradeList.length, redisKeys.cronTrade);
                if (flag == true) {
                    // TURN THE FLAG TO FALSE TO PREVENT CRON JOB BEFORE CURRENT CRON JOB COMPLETES
                    flag = false
                    // IF LAST SYNC LENGTH IS LESS THAN FETCHED REDIS LIST LENGTH, MEANS I THAT IF LIST HAS BEEN UPDATED WITH MORE ENTRIES
                    if (Number(lastTradeListLength) < tradeList.length) {
                        // IT SLICES THE NEW PART OF FETCHED ARRAY
                        newTrades = tradeList.slice(Number(lastTradeListLength));
                        // UPDATES THE LAST SYNC LENGTH SORTED SET WITH LATEST LENGTH AS SCORE
                        redisQueries.addData(redisKeys.cronTrade, tradeList.length, redisKeys.cronTrade);
                        tradeList = [];
                        tradePair = [];
                        // SLICED ARRAY NEEDS TO BE PARSED INTO JSON TO SAVE IT IN MONGODB
                        newTrades.forEach((element) => {
                            tradeDocument = JSON.parse(element);
                            // CHECKS IF THE PAIR OF PARSED DOCUMENT IS IN TRADE_PAIR_CHECK ARRAY. IF NOT, THEN ADDS PAIR TO TRADE PAIR.
                            tradePairCheck = tradePair.includes(tradeDocument.currency_pair);
                            if (tradePairCheck == false)
                                tradePair.unshift(tradeDocument.currency_pair);
                            // ADDS THE PARSED DOCUMENT INTO TRADE_LIST ARRAY
                            tradeList.unshift(tradeDocument);
                        });
                        console.log("Started trades")
                        await Trade.insertMany(tradeList)
                        console.log("\t\tCompleted Trades")
                    }
                    // TURN THE FLAG TO TRUE TO START THE NEXT CRON JOB
                    flag = true
                }
            } catch (error) {
                console.log("ERROR LOG  =====================================================>  INSERT_TRADE_CRON CATCH BLOCK")
                console.log("ERROR LOG  ====> ", error.message)
            }
        })
    }
}
