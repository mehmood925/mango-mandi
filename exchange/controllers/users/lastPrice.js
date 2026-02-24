// IMPORT FILES
const matchfunc = require("../../utils/matching");
const redisKeys = require("../../enums/redisKeysEnum")
const redisQueries = require("../../utils/redisQueries");
const responseCode = require("../../enums/ResponseCodesEnum");
const responseEmit = require("../../enums/ResponseEmitsEnum")
const responseMessage = require("../../enums/ResponseMessagesEnum")
const Trade = require("../../model/trademodel")
// IMPORT LIBRARIES
const mongoose = require("mongoose");

// FUNCTIONS

async function lastPrice(req, res) {
   try {
      //console.log("\n\n-----------------------------------------------------------------------------------IN LAST PRICE FUNCTION")
      //console.log("-----------------------------------------------------------------------------------query")
      //console.log(req.query)
      //console.log("---------------------------------------------------------------------------------------")
      if (req.query.pair == undefined || typeof req.query.pair != "string") {
         console.log("ERROR LOG  =====================================================>  LAST_PRICE.JS GET PRICE ERROR")
         return res.status(responseCode.SUCCESS).json({
            code: responseCode.SUCCESS,
            price: 0
         });
      }
      let lastTrade = await Trade.find({
         currency_pair: req.query.pair
      }).sort({
         _id: -1
      }).limit(1)
      if (lastTrade) {
         let response = lastTrade[0]
         return res.status(responseCode.SUCCESS).json({
            code: responseCode.SUCCESS,
            price: response.price
         });
      } else {
         console.log("ERROR LOG  =====================================================>  LAST_PRICE.JS GET PRICE ERROR")
         return res.status(responseCode.SUCCESS).json({
            code: responseCode.SUCCESS,
            price: 0
         });
      }
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  LAST_PRICE.JS CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
      return res.status(responseCode.INTERNALSERVERERROR).json({
         code: responseCode.INTERNALSERVERERROR,
         price: 0,
      });
   }
}

// EXPORT FUNCTION
module.exports = {
   lastPrice
};
