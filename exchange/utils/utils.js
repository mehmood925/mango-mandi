// IMPORT FILES
const ref = require("../enums/keyWordsEnum")
const order = require("../model/ordermodel");
const redisQueries = require("./redisQueries");
const redisKeys = require("../enums/redisKeysEnum")
const responseEmit = require("../enums/ResponseEmitsEnum")

//IMPORT LIBRARIES
const fs = require('fs');
const AdmZip = require('adm-zip');
const {
   ObjectId
} = require("mongodb");
const mongoose = require("mongoose");
mongoose.set('useFindAndModify', false);

// VARIABLE INITIALIZATION
var takerfees = 0.025; // THIS IS DEFAULT TAKER FEE
let previousDate = 0

// FUNCTIONS

function trading(maker, taker, amount, price) {
   // THIS IS TRADING FUNCTION AND IT CREATES THE QUERIES FOT USER WALLETS AND SENDS THEM TO CRON FUNCTION WHERE THESE QUERIES GETS EXECUTED
   try {
      let obj1 = maker
      let obj2 = taker
      let obj1Date = new Date(obj1.created_at)
      let obj2Date = new Date(obj2.created_at)
      let makerTime = obj1Date.getTime()
      let takerTime = obj2Date.getTime()
      let _id = mongoose.Types.ObjectId();
      let exchangeFee;
      let created_at = new Date();
      let total = amount * price;
      total = parseFloat(total).toFixed(8)
      if (taker.action == ref.action_sell || taker.action == ref.action_SELL) {
         exchangeFee = (takerfees * total) / 100;
         exchangeFee = parseFloat(exchangeFee).toFixed(8)
      } else {
         exchangeFee = (takerfees * amount) / 100;
      }
      var savetrading = { // THIS DOCUMENT GETS EMITTED TO FRONT END
         _id: _id,
         price: price,
         amount: amount,
         currency_pair: taker.pair,
         maker_id: maker.user_id,
         taker_id: taker.user_id,
         maker_order_id: maker._id,
         taker_order_id: taker._id,
         type: taker.action,
         fee: exchangeFee,
         created_at: created_at,
      };
      redisQueries.addDataCron(redisKeys.trades, savetrading);
      if (takerTime > makerTime) { // THIS CHECK ID TO MAKE SURE THAT FEE GETS DEDUCTED FROM TAKER. AS IN MATCHING, ONE ORDER IS TREATED BOTH AS MAKER AND TAKER
         if (savetrading.type == ref.action_sell || savetrading.type == ref.action_SELL) {
            sellCurrencyupdate(savetrading.maker_id, total, maker.sell_currency);
            buyCurrencyupdate(savetrading.maker_id, savetrading.amount, maker.buy_currency);
            sellCurrencyupdate(savetrading.taker_id, savetrading.amount, taker.sell_currency);
            buyCurrencyupdate(savetrading.taker_id, total - exchangeFee, taker.buy_currency);
         } else {
            sellCurrencyupdate(savetrading.maker_id, savetrading.amount, maker.sell_currency);
            buyCurrencyupdate(savetrading.maker_id, total, maker.buy_currency);
            sellCurrencyupdate(savetrading.taker_id, total, taker.sell_currency);
            buyCurrencyupdate(savetrading.taker_id, savetrading.amount - exchangeFee, taker.buy_currency);
         }
      } else {
         if (savetrading.type == ref.action_sell || savetrading.type == ref.action_SELL) {
            sellCurrencyupdate(savetrading.maker_id, total, maker.sell_currency);
            buyCurrencyupdate(savetrading.maker_id, savetrading.amount - exchangeFee, maker.buy_currency);
            sellCurrencyupdate(savetrading.taker_id, savetrading.amount, taker.sell_currency);
            buyCurrencyupdate(savetrading.taker_id, total, taker.buy_currency);
         } else {
            sellCurrencyupdate(savetrading.maker_id, savetrading.amount, maker.sell_currency);
            buyCurrencyupdate(savetrading.maker_id, total - exchangeFee, maker.buy_currency);
            sellCurrencyupdate(savetrading.taker_id, total, taker.sell_currency);
            buyCurrencyupdate(savetrading.taker_id, savetrading.amount, taker.buy_currency);
         }

      }
      //console.log("emiting from utils.trading");
      process.emit(responseEmit.trades, savetrading);
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  UTILS.JS: TRADING FUNCTION CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
   }
}

function buyCurrencyupdate(id, amount, currency) { // THIS FUNCTION CREATES THE QUERY TO UPDATE THE BUY WALLET AFTER AND THIS IS EXECUTED IN CRON FUNCTION
   let buywalletUpdateQuery = {
      id: id,
      query: {
         updateOne: {
            filter: {
               user_id: ObjectId(id),
               symbol: currency
            },
            update: {
               $inc: {
                  balance: parseFloat(amount).toFixed(8)
               }
            },
         }
      }
   };
   redisQueries.addDataCron(redisKeys.buywalletBalance, buywalletUpdateQuery)
}

function sellCurrencyupdate(id, amount, currency) { // THIS FUNCTION CREATES THE QUERY TO UPDATE THE SELL WALLET AFTER AND THIS IS EXECUTED IN CRON FUNCTION
   let sellwalletUpdateQuery = {
      id: id,
      query: {
         updateOne: {
            filter: {
               user_id: ObjectId(id),
               symbol: currency
            },
            update: {
               $inc: {
                  hold_balance: -parseFloat(amount).toFixed(8)
               }
            },
         }
      },
   };
   redisQueries.addDataCron(redisKeys.sellwalletBalance, sellwalletUpdateQuery)
}

async function getopenOrderbyID(pair, id) { // THIS FUNCTION GETS ALL OPEN AND PARTIAL FILLED ORDERS, PARSES THESE ORDERS INTO DOCUMENTS AND IF THEIR ID MATCH THE ID PROVIDED, IT ADDS THOSE MATCHED ORDERS IN AN ARRAY AND RETURNS THAT ARRAY
   try {
      let openOrderbyID = [];
      let allopenbuyOrders = await redisQueries.getallData(ref.buyColon + pair);
      let allopensellOrders = await redisQueries.getallData(ref.sellColon + pair);
      let allopenOrders = allopenbuyOrders.concat(allopensellOrders);
      allopenOrders.forEach((element) => {
         parseValue = JSON.parse(element);
         if (parseValue.user_id == id) {
            if (parseValue.status == ref.status_open || parseValue.status == ref.status_partial_filled) {
               let obj = {
                  time: parseValue.created_at,
                  _id: parseValue._id,
                  pair: parseValue.pair,
                  type: parseValue.type,
                  action: parseValue.action,
                  price: parseValue.unit_price,
                  filled: parseFloat(parseValue.filled_amount),
                  amount: parseFloat(parseValue.amount),
                  total: (parseFloat(parseValue.amount) * parseFloat(parseValue.unit_price)).toFixed(8),
                  status: parseValue.status,
               };
               openOrderbyID.push(obj);
            }
         }
      });
      return openOrderbyID;
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  UTILS.JS: GET_OPEN_ORDER_BY_ID FUNCTION CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
   }
}

function createLogsFile(maker, taker, date) {
   try {
      let todayDate = date.getUTCDate() + "_" + date.getUTCMonth() + "_" + date.getUTCFullYear()
      //console.log(previousDate)
      if (previousDate != 0 && previousDate < date.getUTCDate()) {
         var zip = new AdmZip();
         // add local file
         zip.addLocalFile(`./logsFolder/${todayDate}_logsFile.txt`, "wholedayTradeInfo");
         fs.writeFileSync(`${__dirname}/../logsFolder/${todayDate}_logsFile.zip`, zip.toBuffer());
         fs.unlink(`${__dirname}/../logsFolder/${todayDate}_logsFile.zip`, (err) => {
            if (err) {
               console.log("Error occured while deleting file", err)
               return
            }
            //file removed
         })
      }
      const content = `-----------------------------------------------------------------------------------------------------------------------------\n[${date}] TradeCurrencyPair:${taker.pair}, TradeType: ${taker.action}, MakerID:${maker.user_id}, MakerOrderID: ${maker._id}, MakerStatus: ${maker.status}, MakerAmount: ${maker.amount}, TakerID: ${taker.user_id}, TakerOrderID: ${taker._id}, TakerStatus: ${taker.status}, TakerAmount: ${taker.amount} -----------------------------------------------------------------------------------------------------------------------------\n`
      fs.appendFile(`${__dirname}/../logsFolder/${todayDate}_logsFile.txt`, content, err => {
         if (err) {
            console.log("Error occurred during writing log file", err)
            return
         }
      })
      previousDate = date.getUTCDate()
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  UTILS.JS: CRETE_LOGS_FILE FUNCTION CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
   }
}

// EXPORT UTILITY FUNCTIONS
module.exports = {
   getopenOrderbyID,
   trading,
   sellCurrencyupdate,
   buyCurrencyupdate,
   createLogsFile
};
