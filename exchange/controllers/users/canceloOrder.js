// IMPORT FILES
const order = require("../../model/ordermodel");
const key = require("../../enums/keyWordsEnum")
const balance = require("../../model/walletmodel");
const redisQueries = require("../../utils/redisQueries")
const responseCode = require("../../enums/ResponseCodesEnum");
const responseEmit = require("../../enums/ResponseEmitsEnum")
const responseMessage = require("../../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const {
   ObjectId
} = require("mongodb");


// VARIABLES
let order_id, findResult, pair, parseObject, checkcancelOrder, filter
let update, cancelResult, total, balanceResult, pairArray


// FUNCTION

// THIS FUNCTION FINDS THE ORDER FROM DATABSE, IF FOUND, THEN IT TRIES TO REMOVE THE DOCUMENT FROM REDIS.
// IF SUCCESSFUL, THEN IT CHANGES THE STATUS OF DOCUMENT IN DATABASE AND THEN IT UPDATES THE WALLET BACK TO ORIGINAL STATE
async function cancelOrder(req, res) {
   try {
      console.log("\n\n-----------------------------------------------------------------------------------IN CANCEL ORDER FUNCTION")
      console.log("-----------------------------------------------------------------------------------BODY")
      console.log(req.body)
      console.log("-----------------------------------------------------------------------------------")

      // IF INVALID USER_ID OR ORDER-ID PROVIDED, CODE THROWS ERROR RESPONSE
      if (!req.body.orderId || !req.body.user_id || typeof req.body.orderId != key.string || typeof req.body.user_id != key.string) {
         console.log("ERROR LOG  =====================================================>  CANCEL_ORDER.JS INVALID USER_ID OR ORDER_ID")
         return res.status(responseCode.BADREQUEST).json({
            code: responseCode.BADREQUEST,
            message: responseMessage.InvalidInputsProvidedPleaseFillTheFormAccurately,
            data: [],
         });
      }
      order_id = req.body.orderId;
      findResult = await order.findById(order_id)
      if (findResult) {
         
         console.log("-----------------------------------------------------------------------------------ORDER FOUND FROM DB")
         console.log(findResult)
         console.log("-------------------------------------------------------------------------------------------------")

         pair = findResult.action + ":" + findResult.pair;
         // FETCHED DOCUMENT NEEDS TO STRINGIFY TO MATCH THE DOCUMENT IN REDIS TO REMOVE IT
         parseObject = JSON.stringify(findResult);
         console.log("-----------------------------------------------------------------------------------ORDER STRINGIFIED")
         console.log(parseObject)
         console.log("-------------------------------------------------------------------------------------------------")
         checkcancelOrder = await redisQueries.remove(pair, parseObject);
         if (checkcancelOrder != 0) {
            console.log("-----------------------------------------------------------------------------------ORDER REMOVED FROM REDIS")
            filter = {
               _id: ObjectId(order_id)
            };
            update = {
               status: key.status_cancel
            };
            cancelResult = await order.findOneAndUpdate(filter, update)
            if (cancelResult) {
               console.log("-----------------------------------------------------------------------------------ORDER UPDATED IN DB")   
               // QUERY CREATION BASED ON BUY ORDER
               if (cancelResult.action == key.action_buy) {
                  total = cancelResult.amount * cancelResult.unit_price;
                  filter = {
                     user_id: ObjectId(req.body.user_id),
                     symbol: cancelResult.sell_currency
                  };
                  update = {
                     $inc: {
                        balance: +parseFloat(total),
                        hold_balance: -parseFloat(total)
                     }
                  };
               }
               // QUERY CREATION BASED ON SELL ORDER
               if (cancelResult.action == key.action_sell) {
                  filter = {
                     user_id: ObjectId(req.body.user_id),
                     symbol: cancelResult.sell_currency
                  };
                  update = {
                     $inc: {
                        balance: +parseFloat(cancelResult.amount),
                        hold_balance: -parseFloat(cancelResult.amount)
                     }
                  };
               }
               balanceResult = await balance.findOneAndUpdate(filter, update)
               if (balanceResult) {
                  console.log("-----------------------------------------------------------------------------------WALLET UPDATED")
                  // EMITS THE REQUIRED CHANGES IN FRONT END
                  process.emit(responseEmit.orderCancel, findResult);
                  process.emit(responseEmit.marketInfoEmit);
                  pairArray = [];
                  pairArray.push(findResult.pair);
                  process.emit(responseEmit.marketInfoPairEmit, pairArray);
                  console.log("-----------------------------------------------------------------------------------ORDER CANCEL PASSED")
                  return res.status(responseCode.SUCCESS).json({
                     code: responseCode.SUCCESS,
                     message: responseMessage.youHaveCancelledYourOrder,
                     data: [],
                  });
               }
               console.log("ERROR LOG  =====================================================>  CANCEL_ORDER.JS COULD NOT UPDATE WALLET")
               return res.status(responseCode.INTERNALSERVERERROR).json({
                  code: responseCode.INTERNALSERVERERROR,
                  message: responseMessage.weCouldNotFindYourWallet,
                  data: [],
               });
            }
            console.log("ERROR LOG  =====================================================>  CANCEL_ORDER.JS COULD NOT UPDATE DATABASE")
            return res.status(responseCode.INTERNALSERVERERROR).json({
               code: responseCode.INTERNALSERVERERROR,
               message: responseMessage.weCouldNotUpdateOrderStatus,
               data: [],
            });
         } else {
            console.log("ERROR LOG  =====================================================>  CANCEL_ORDER.JS COULD NOT REMOVE ORDER FROM REDIS")
            return res.status(responseCode.INTERNALSERVERERROR).json({
               code: responseCode.INTERNALSERVERERROR,
               message: responseMessage.someTechnicalErrorOccuredPleaseContactSupport,
               data: [],
            });
         }
      }
      console.log("ERROR LOG  =====================================================>  CANCEL_ORDER.JS COULD NOT FIND ORDER IN MONGODB")
      return res.status(responseCode.NOTFOUND).json({
         code: responseCode.NOTFOUND,
         message: responseMessage.weCouldNotFindAnyOrderForCancellation,
         data: [],
      });
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  CANCEL_ORDER.JS CATCH BLOCK")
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
   cancelOrder
};
