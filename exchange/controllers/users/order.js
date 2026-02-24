// IMPORT FILES
const matchfunc = require("../../utils/matching");
const redisKeys = require("../../enums/redisKeysEnum")
const redisQueries = require("../../utils/redisQueries");
const responseCode = require("../../enums/ResponseCodesEnum");
const responseEmit = require("../../enums/ResponseEmitsEnum")
const responseMessage = require("../../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const mongoose = require("mongoose");

// VARIABLES
let ID, created_at, fees, result, response

// FUNCTIONS

// THIS FUNCTION GETS THE FILTERED REQUEST BODY AND CREATES A DOCUMENT TO SAVE IN REDIS WITH AN ARRANGEMENT TO MATCH MONGODB WITH REDIS
// THEN IT ADDS THAT DOCUMENT TO REDIS SETS AND EMITS TO FRONT END
async function order(req, res) {
   try {
      //console.log("\n\n-----------------------------------------------------------------------------------IN ORDER FUNCTION")
      //console.log("-----------------------------------------------------------------------------------BODY")
      //console.log(req.body)
      //console.log("---------------------------------------------------------------------------------------")
      
      ID = mongoose.Types.ObjectId();
      created_at = new Date();
      fees = 0.5;
      // DOCUMENT TO SAVE IN REDIS DATABASE
      result = {
         total_amount: Number(req.body.amount),
         amount: Number(req.body.amount),
         filled_amount: 0,
         fee: fees,
         unit_price: Number(req.body.unit_price),
         status: req.body.status,
         _id: ID,
         type: req.body.type,
         user_id: req.body.user_id,
         action: req.body.action,
         buy_currency: req.body.buy_currency,
         sell_currency: req.body.sell_currency,
         pair: req.body.pair,
         close_time: created_at,
         created_at: created_at,
         updated_at: created_at,
         deleted_at: created_at,
      };
      // console.log("-----------------------------------------------------------------------------------RESULT OBJECT CREATED TO STORE IN REDIS")
      // console.log(result)
      // console.log("-----...................................----------------------------------------------------------------------------------")
      redisQueries.addDataCron(redisKeys.orders, result);
      redisQueries.addDataCron(redisKeys.updateOrder, result);
      redisQueries.addData(result.action + ":" + result.pair, result.unit_price, result);
      //console.log("-----------------------------------------------------------------------------------RESULT DOCUMENT ADDED TO REDIS")
      console.log(result.amount)
      process.emit(responseEmit.orderPlace, result);
      //console.log("-----------------------------------------------------------------------------------------------------------------")
      //console.log("-----------------------------------------------------------------------------------EMIT FUNCTION CALLED")
      // CALLS THE MATCH FUNCTION AND WAITS FOR THE RESPONSE TO RETURN BEFORE IT SENDS RESPONSE TO CLIENT
      response = await matchfunc.match(result);
      //console.log("-----------------------------------------------------------------------------------MATCHING FUNCTION RESPONSE RECEIVED")
      return res.status(responseCode.SUCCESS).json({
         code: responseCode.SUCCESS,
         message: responseMessage.youHaveSuccessfullyPlacedYourOrder,
         data: response
      });
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  ORDER.JS CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
      return res.status(responseCode.INTERNALSERVERERROR).json({
         code: responseCode.INTERNALSERVERERROR,
         message: responseMessage.someTechnicalErrorOccuredPleaseContactSupport,
         data: [],
      });
   }
}

// EXPORT FUNCTION
module.exports = {
   order
};
