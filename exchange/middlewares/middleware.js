// IMPORT FILES
const User = require("../model/userModel");
const key = require("../enums/keyWordsEnum")
const balance = require("../model/walletmodel");
const Trade = require("../model/trademodel");
const responseCode = require("../enums/ResponseCodesEnum");
const responseMessage = require("../enums/ResponseMessagesEnum")
const Joi = require('joi')
const supportedPairs = require('../model/supportedPairs')

// IMPORT LIBRARIES
const {
   ObjectId
} = require("mongodb");
const mongoose = require("mongoose");
mongoose.set('useFindAndModify', false);


// VARIABLES

let filter, update, marketResult, result, tradePassword, tradePassResult, passMatch, updateResult

// FUNCTIONS

// THIS FUNCTION CHECKS IF THE ORDER IS MARKET ORDER OR NOT
// IF THIS IS MARKET ORDER, THEN IT FETCHED THE LAST TRADE FROM DATABASE AND FETCHED ITS UNIT PRICE
// THEN IT SENDS THE REQUEST TO NEXT PIPELINE FUNCTION WITH UNIT PRICE WHICH IT GOT FROM LAST TRADE
async function marketOrdersCheck(req, res, next) {
   try {
      //console.log("-----------------------------------------------------------------------------------IN MARKET_ORDERS_CHECK FUNCTION")
      // console.log("-----------------------------------------------------------------------------------BODY")
      // console.log(req.body)
      // console.log("-----------------------------------------------------------------------------------")
      if (req.body.type == key.type_market || req.body.type == key.type_marketCaps) {
         //console.log("-----------------------------------------------------------------------------------MARKET ORDER DETECTED")
         // IF UNIT PRICE IS PROVIDED WITH MARKET ORDER, THEN THROWS ERROR RESPONSE
         if (req.body.unit_price && req.body.unit_price != "") {
            console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: MARKET_ORDERS_CHECK ==> MARKET ORDER UNIT PRICE ERROR")
            return res.status(responseCode.BADREQUEST).json({
               code: responseCode.BADREQUEST,
               message: responseMessage.youCannotSetUnitPriceForTheMarketOrder,
               data: [],
            });
         }
         filter = {
            currency_pair: req.body.pair,
         };
         // FETCHES THE LAST TRADE FROM DATABASE
         marketResult = await Trade.findOne(filter).sort({
            created_at: key.sort_desc,
         })
         if (marketResult) {
            // console.log("-----------------------------------------------------------------------------------LAST TRADE MARKET ORDER")
            // console.log(marketResult)
            // console.log("-----------------------------------------------------------------------------------")

            // IF TRADE FOUND, SETS ITS UNIT PRICE TO UNIT PRICE OF BODY AND GIVES IT TO NEXT FUNCTION IN PIPELINE
            req.body.unit_price = parseFloat(marketResult.price).toFixed(8);
            if (req.body.buy != undefined) {
               req.body.buy_currency = req.body.buy
               req.body.sell_currency = req.body.sell
            }
            req.body.status = key.order_default_status
            //console.log("-----------------------------------------------------------------------------------MARKET ORDER CHECK PASSED")
            next();
         } else {
            // IF COULD NOT FIND THE LAST TRADE, SENDS THE APPROPRIATE ERROR MESSAGE RESPONSE
            console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: MARKET_ORDERS_CHECK ==> COULD NOT GET LAST TRADE FROM MONGO DB")
            return res.status(responseCode.INTERNALSERVERERROR).json({
               code: responseCode.INTERNALSERVERERROR,
               message: responseMessage.sorryWeCouldNotFindTheMarketPrice,
               data: [],
            });
         }
      } else {
         // IF ORDER IS NOT MARKET ORDER, THEN CHECKS IF THE UNIT PRICE PROVIDED IS VALID OR NOT
         //console.log("-----------------------------------------------------------------------------------LIMIT ORDER DETECTED")
         if (req.body.unit_price == "" || req.body.unit_price == undefined) {
            // IF UNIT PRICE IS INVALID, THEN SENDS APPROPRIATE ERROR MESSAGE RESPONSE
            console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: MARKET_ORDERS_CHECK ==> LIMIT ORDER UNIT PRICE ERROR")
            return res.status(responseCode.BADREQUEST).json({
               code: responseCode.BADREQUEST,
               message: responseMessage.sorryUnitPriceCannotBeLeftEmpty,
               data: [],
            });
         }
         // IF UNIT PRICE IS VALID, THEN GIVES THE CONTROL TO NEXT FUNCTION IN PIPELINE
         //console.log("-----------------------------------------------------------------------------------MARKET ORDER CHECK COMPLETED")
         next();
      }

   } catch (error) {
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: AMRKET_ORDERS_CHECK ==> CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
      return res.status(responseCode.INTERNALSERVERERROR).json({
         code: responseCode.INTERNALSERVERERROR,
         message: responseMessage.weAreSorryToInformYouThatThereWreSomeLogicalErrors,
         data: [],
      });
   }
}

// THIS FUNCTION CHECKS THE PRO6 MARKET PRICE IF CURRENCY PAIT INCLUDES PRO6
// IF TRUE, THEN IT FINDS THE LAST TRADE OF PRO6 COIN AND FETCHES THE UNIT PRICE FROM THIS TRADE
async function checkProMarketPice(req, res, next) {
   try {
      //console.log("-----------------------------------------------------------------------------------IN CHECK_PRO_MARKET_PRICE FUNCTION")
      // console.log("-----------------------------------------------------------------------------------BODY")
      // console.log(req.body)
      // console.log("----------------------------------------------------------------------------------")
      //console.log("IN CHECK_PRO_MARKET_PRICE FUNCTION")
      // CHECKS IF THE BUY OR SELL CURRENCY IS PRO6
      if (req.body.buy_currency == key.PRO6 || req.body.sell_currency == key.PRO6) {
         //console.log("-----------------------------------------------------------------------------------PRO6 COIN DETECTED")
         filter = {
            currency_pair: req.body.pair,
         };
         // FETCHES THE LAST TRADE MADE OF PRO6
         result = await Trade.findOne(filter).sort({
            created_at: key.sort_desc,
         })
         if (result) {
            // console.log("-----------------------------------------------------------------------------------PRO6 LAST TRADE FOUND")
            // console.log(result)
            // console.log("-----------------------------------------------------------------------------------")
            // IF TRADE FOUND, IT COMPARES THE TRADE UNIT PRICE WITH UNIT PRICE OF ORDER BODY
            if (result.price <= parseFloat(req.body.unit_price).toFixed(8)) {
               // IF UNIT PRICE IS EQUAL OR GREATER THAN LAST TRADE PRICE, THEN GIVES THE CONTROLL TO NEXT FUNCTION IN PIPELINE
               //console.log("-----------------------------------------------------------------------------------CHECK_PRO6_MARKET_PPRICE FUNCTION PASSED")
               next();
            } else {
               // IF PRICE IS LESS THAN THE LAST TRADE PRICE, IT SENDS THE APPROPRIATE ERROR MESSAGE RESPONSE
               //console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_PRO6_MARKET_PRICE ==> UNIT PRICE ERROR")
               return res.status(responseCode.INTERNALSERVERERROR).json({
                  code: responseCode.INTERNALSERVERERROR,
                  message: responseMessage.priceMustBeGreaterThanTheMarketPrice,
                  data: [],
               });
            }
         } else {
            //console.log("-----------------------------------------------------------------------------------PRO6 LAST TRADE COULD NOT BE FOUND")
            //console.log("-----------------------------------------------------------------------------------CHECK_PRO6_MARKET_PPRICE FUNCTION PASSED")
            // IF PRO6 TRADE NOT FOUND IN MONGODB, THEN IT GIVES CONTROL TO NEXT FUNCTION IN PIPELINE
            next();
         }
      } else {
         //console.log("-----------------------------------------------------------------------------------ETH COIN DETECTED")
         //console.log("-----------------------------------------------------------------------------------CHECK_PRO6_MARKET_PPRICE FUNCTION PASSED")
         // IF THE ORDER DOES NOT HAS PRO6 COIN, THEN IT GIVES CONTROL TO NEXT FUNCTION IN PIPELINE
         next();
      }

   } catch (error) {
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_PRO6_MARKET_PRICE ==> CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
      return res.status(responseCode.INTERNALSERVERERROR).json({
         code: responseCode.INTERNALSERVERERROR,
         message: responseMessage.weAreSorryToInformYouThatThereWreSomeLogicalErrors,
         data: [],
      });
   }
}

// THIS FUNCTION CHECKS IF THE USER HAS THEIR TRADE PASSWORD PROPERTY TURNED ON.
// IF IT IS TURNED ON, THEN IT CHECKS THE PROVIDED TRADE PASSWORD, IF IT MATCHES, THEN IT PASSES TO NEXT FUNCTION
async function checkTradePassword(req, res, next) {
   try {
      //console.log("-----------------------------------------------------------------------------------IN CHECK_TRADE_PASSWORD FUNCTION")
      // console.log("-----------------------------------------------------------------------------------BODY")
      // console.log(req.body)
      // console.log("-----------------------------------------------------------------------------------")
      //req.body.tradePassword = "Mage4321@"
      tradePassword = req.body.tradePassword;
      // FINDS THE USER BASED ON USER ID
      tradePassResult = await User.findOne({
         _id: ObjectId(req.body.user_id),
      })
      if (tradePassResult) {
         // console.log("-----------------------------------------------------------------------------------USER FOUND FROM DB")
         // console.log(tradePassResult)
         // console.log("-----------------------------------------------------------------------------------")
         // IF USER IS FOUND, THEN IT CHECKS THE TRADE PASSWORD STATUS FOR THAT USER
         if (tradePassResult.TradePasswordStatus == true) {
            // IF TRADE PASSWORD STATUS IS ON, THEN IT CHECKS THE PROVIDED TRADE PASSWORD VALIDITY
            if (tradePassword == "" || tradePassword == undefined) {
               // IF TRADE PASSWORD PROVIDED IS INVALID THEN IT SENDS THE APPROPRIATE ERROR RESPONSE
               console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_TRADE_PASSWORD ==> TRADE PASSWROD UNDEFINED")
               return res.status(responseCode.INTERNALSERVERERROR).json({
                  code: responseCode.INTERNALSERVERERROR,
                  message: responseMessage.pleaseEnterYourTradePassword,
                  data: [],
               });
            }
            // IF TRADE PASSWORD IS VALID, THEN IT VERIFIES THE PASSWORD IN MONG0DB
            passMatch = await tradePassResult.verifyPassword(tradePassResult.TradePassword, tradePassword)
            // IF PASSWORD IS CORRECT, SENDS THE REQUEST TO NEXT FUNCTION IN PIPELINE
            if (passMatch == true) {
               //console.log("-----------------------------------------------------------------------------------TRADE PASSWORD VERIFIED")
               next();
            } else {
               // IF PASSWORD IS INCORRECT, THEN SENDS APPROPRIATE ERROR MESSAGE
               console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_TRADE_PASSWORD ==> COULD NOT VERIFY TRADE PASSWORD")
               return res.status(responseCode.INTERNALSERVERERROR).json({
                  code: responseCode.INTERNALSERVERERROR,
                  message: responseMessage.tradePasswordIsIncorrect,
                  data: [],
               });
            }
         } else {
            // IF USER TRADE PASSWORD STATUS IS NOT ACTIVE, THEN SIMPLY PASS THE REQUEST TO NEXT FUNCTION IN PIPELINE
            //console.log("-----------------------------------------------------------------------------------TRADE PASSWORD IS DISABLED FOR THIS USER")
            //console.log("-----------------------------------------------------------------------------------TRADE PASSWORD CHECK FUNCTION PASSED")
            next();
         }
      } else {
         console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_TRADE_PASSWORD ==> COULD NOT FIND USER FROM DATABASE")
         // IF USER IS NOT FOUND, THEN SENDS THE APPROPRIATE ERROR RESPONSE
         return res.status(responseCode.INTERNALSERVERERROR).json({
            code: responseCode.INTERNALSERVERERROR,
            message: responseMessage.thisAccountDoesNotExist,
            data: [],
         });
      }

   } catch (error) {
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_TRADE_PASSWORD ==> CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
      return res.status(responseCode.INTERNALSERVERERROR).json({
         code: responseCode.INTERNALSERVERERROR,
         message: responseMessage.weAreSorryToInformYouThatThereWreSomeLogicalErrors,
         data: [],
      });
   }
}

// THIS FUNCTION CHECKS THE BALANCE AGAINST THE ORDER, AND UPDATES THE WALLET
async function checkBalance(req, res, next) {
   try {
      //console.log("-----------------------------------------------------------------------------------IN CHECK_BALANCE FUNCTION")
      // console.log("-----------------------------------------------------------------------------------BODY")
      // console.log(req.body)
      // console.log("-----------------------------------------------------------------------------------")
      if (req.body.action == key.action_buy) {
         // IF REQUEST IS ABOUT BUY ORDER, THEN CALCULATE THE TOTAL PRICE
         total = req.body.amount * req.body.unit_price;
         total = parseFloat(total).toFixed(8)
         // CREATE THE QUERY TO UPDATE THE WALLET
         filter = {
            user_id: ObjectId(req.body.user_id),
            symbol: req.body.sell_currency,
            balance: {
               $gte: parseFloat(total),
            },
         };
         update = {
            $inc: { // THIS QUERY GETS THE AMOUNT FROM WALLET PROPERTY AND PUTS IN HOLD_BALANCE PROPERTY
               balance: -parseFloat(total).toFixed(8),
               hold_balance: parseFloat(total).toFixed(8),
            },
         };
      } else if (req.body.action == key.action_sell) {
         // IF REQUEST IS ABOUT SELL ORDER, THEN CREATE THE QUERY ACCORDINGLY
         filter = {
            user_id: ObjectId(req.body.user_id),
            symbol: req.body.sell_currency,
            balance: {
               $gte: parseFloat(req.body.amount),
            },
         };
         update = {
            $inc: { // THIS QUERY GETS THE AMOUNT FROM WALLET PROPERTY AND PUTS IN HOLD_BALANCE PROPERTY
               balance: -parseFloat(req.body.amount).toFixed(8),
               hold_balance: parseFloat(req.body.amount).toFixed(8),
            },
         };
      } else {
         // IF REQUEST IS NEITHER ABOUT BUY ORDER NOR ABOUT SELL ORDER, THEN IT IS AN INVALID REQUEST, SO SEND THE BADREQUEST RESPONSE
         console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_BALANCE ==> INVALID ORDER. NEITHER BUY NOR SELL")
         return res.status(responseCode.BADREQUEST).json({
            code: responseCode.BADREQUEST,
            message: responseMessage.weAreSorryToInformYouThatThereWreSomeLogicalErrors,
            data: [],
         });
      }
      // EXECUTE THE RESPECTIVE QUERY TO UPDATE THE WALLET.
      updateResult = await balance.findOneAndUpdate(filter, update)
      if (updateResult) {
         // IF WALLET GETS UPDATED SUCCESSFULLY, THEN MOVES TOWARDS NEXT FUNCTION IN PIPELINE
         //console.log("-----------------------------------------------------------------------------------CHECK BALANCE FUNCTION PASSED")
         next();
      } else {
         console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_BALANCE ==> COULD NOT UPDATE WALLET")
      // IF WALLET UPDATE IS A FAILURE, THEN SENDS THE APPROPRIATE CODE RESPONSE
         return res.status(responseCode.INTERNALSERVERERROR).json({
            code: responseCode.INTERNALSERVERERROR,
            message: responseMessage.thereIsNotEnoughBalanceInYourAccount,
            data: [],
         });
      }
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: CHECK_BALANCE ==> CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
      return res.status(responseCode.INTERNALSERVERERROR).json({
         code: responseCode.INTERNALSERVERERROR,
         message: responseMessage.weAreSorryToInformYouThatThereWreSomeLogicalErrors,
         data: [],
      });
   }

}

//VALIDATION ON THE DATA
async function validationParams(req, res, next) {
   if (req.body.user_id == undefined || req.body.action == undefined || req.body.action == undefined || req.body.amount == undefined || req.body.unit_price == undefined || req.body.sell_currency == undefined || req.body.buy_currency == undefined || req.body.pair == undefined || req.body.status == undefined || req.body.type == undefined){
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> ONE OF THE REQUIRED FIELD IS MISSING OR UNDEFINED")
      return res.status(400).json({
         code: 400,
         message: "One of the required field is missing or undefined",
         data: [],
      });
   }
   if (typeof req.body.user_id != 'string' || typeof req.body.action != 'string' || typeof req.body.amount != 'number' || typeof req.body.sell_currency != 'string' || typeof req.body.buy_currency != 'string' || typeof req.body.pair != 'string' || typeof req.body.status != 'string' || typeof req.body.type != 'string'){
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> ONE OF THE REQUIRED FIELD IS PROVIDED WITH INVALID DATA TYPE")
      return res.status(400).json({
         code: 400,
         message: "one of the required field is provided with invalid data type",
         data: [],
      });
   }
   req.body.type=req.body.type.toLowerCase()
   req.body.action=req.body.action.toLowerCase()
   req.body.status=req.body.status.toLowerCase()
   const pairs = await supportedPairs.find({})
   if(!pairs){
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> CURRENCY PAIR VALIDATION FAILED")
      return res.status(400).json({
         code: 400,
         message: "currency pair validation failed",
         data: [],
      });
   }
   const supported = []
   pairs.forEach(pair => {
      supported.push(pair.pair)
   })
   let pairCheck = supported.includes(req.body.pair)
   if(pairCheck == false){
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> THIS CURRENCY PAIR IS NOT SUPPORTED")
      return res.status(400).json({
         code: 400,
         message: "this currency pair is not supported",
         data: [],
      });   
   }
   if (req.body.status !== "open"){
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> INVALID STATUS PROVIDED")
      return res.status(400).json({
         code: 400,
         message: "invalid status provided",
         data: [],
      });
   }
   if(req.body.amount <= 0){
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> AMOUNT MUST BE GREATER THAN ZERO")
      return res.status(400).json({
         code: 400,
         message: "amount must be greater than zero",
         data: [],
      });   
   }
   
   if (req.body.type == "limit") {
      if (typeof req.body.unit_price != "number" || req.body.unit_price <= 0){
         console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> UNIT PRICE MUST BE GREATER THAN ZERO")
         return res.status(400).json({
            code: 400,
            message: " unit price cannot be zero or a negative numer",
            data: [],
         });
      }
   } else if (req.body.type == "market") {
      if (typeof req.body.unit_price != "string" || req.body.unit_price != ""){
         console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> YOU CANNOT SET UNIT PRICE IN MARKET ORDER")
         return res.status(400).json({
            code: 400,
            message: "you cannot provide unit price in market order",
            data: [],
         });
      }
   } else {// else if (req.body.type == "stop")
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> INVALID ORDER TYPE PROVIDED. NEITHER LIMIT NOR MARKET NOR STOP")
         return res.status(400).json({
         code: 400,
         message: "invalid order type provided. It was neither limit nor market.",
         data: [],
      });
   }
   if (req.body.action == 'buy') {
      let pair = req.body.pair.split("_")
      let baseCurrency = pair[1]
      let actionCurrency = pair[0]
      if ((baseCurrency == req.body.sell_currency) && (actionCurrency == req.body.buy_currency)) {
        // console.log("valid pair")
      } else {
         console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> BUY CURRENCY OR SELL CURRENCY DATA DOES NOT MATCH CURRENCY PAIR")
         return res.status(400).json({
            code: 400,
            message: "buy currenct or sell currency data does not match currency pair",
            data: [],
         });
      }
   } else if (req.body.action == 'sell') {
      let pair = req.body.pair.split("_")
      let baseCurrency = pair[1]
      let actionCurrency = pair[0]
      if ((baseCurrency == req.body.buy_currency) && (actionCurrency == req.body.sell_currency)) {
        // console.log("valid pair")
      } else {
         console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> BUY CURRENCY OR SELL CURRENCY DATA DOES NOT MATCH CURRENCY PAIR")
         return res.status(400).json({
            code: 400,
            message: "buy currenct or sell currency data does not match currency pair",
            data: [],
         });
      }
   } else{
      console.log("ERROR LOG  =====================================================>  MIDDLEWARE.JS: VALIDATE_PARAMS ==> INVALID ACTION PROVIDED. NEITHER BUY NOR SELL")
      return res.status(400).json({
         code: 400,
         message: "Invalid action provided. It is neither Buy nor sell",
         data: [],
      });
   }

   next()
}

// //JOI VALIDATION ON THE DATA
// async function validationParams(req, res, next) {
//    let schema={}
//    const pairs = await supportedPairs.find({})
//    const pairArr = []
//    pairs.forEach(pair => {
//       pairArr.push(pair.pair)
//    })
//    if(req.body.type=="limit"){
//       schema = {
//          user_id: Joi.string().required(),
//          status: Joi.string().required(),
//          tradePassword: Joi.string().required(),
//          pair: Joi.string().valid(pairArr).required().error((err) => {
//             return err.map(error => {
//                if (error.type == "any.allowOnly") {
//                   return {
//                      message: "Please enter correct pair"
//                   };
//                }
//             })
//          }),
//          type: Joi.string().required(),
//          action: Joi.string().regex(/^[A-Za-z]+$/).required().error((errors) => {
//             return errors.map(error => {
//                if (error.type == "string.regex.base") {
//                   return {
//                      message: "Please enter correct action"
//                   };
//                }
//             })
//          }),
//          buy_currency: Joi.string().regex(/^[A-Z]+$/).required().error((errors) => {
//             return errors.map(error => {
//                if (error.type == "string.regex.base") {
//                   return {
//                      message: "Please enter correct buy_currency"
//                   };
//                }
//             })
//          }),
//          sell_currency: Joi.string().regex(/^[A-Z]+$/).required().error((errors) => {
//             return errors.map(error => {
//                if (error.type == "string.regex.base") {
//                   return {
//                      message: "Please enter correct sell_currency"
//                   };
//                }
//             })
//          }),
//          amount: Joi.number().positive().required(),
//          unit_price: Joi.number().positive().required()
//       }
//    }else{
//        schema = {
//          user_id: Joi.string().required(),
//          status: Joi.string().required(),
//          tradePassword: Joi.string().required(),
//          pair: Joi.string().valid(pairArr).required().error((err) => {
//             return err.map(error => {
//                if (error.type == "any.allowOnly") {
//                   return {
//                      message: "Please enter correct pair"
//                   };
//                }
//             })
//          }),
//          type: Joi.string().required(),
//          action: Joi.string().regex(/^[A-Za-z]+$/).required().error((errors) => {
//             return errors.map(error => {
//                if (error.type == "string.regex.base") {
//                   return {
//                      message: "Please enter correct action"
//                   };
//                }
//             })
//          }),
//          buy_currency: Joi.string().regex(/^[A-Z]+$/).required().error((errors) => {
//             return errors.map(error => {
//                if (error.type == "string.regex.base") {
//                   return {
//                      message: "Please enter correct buy_currency"
//                   };
//                }
//             })
//          }),
//          sell_currency: Joi.string().regex(/^[A-Z]+$/).required().error((errors) => {
//             return errors.map(error => {
//                if (error.type == "string.regex.base") {
//                   return {
//                      message: "Please enter correct sell_currency"
//                   };
//                }
//             })
//          }),
//          amount: Joi.number().positive().required(),
//          price: Joi.number().positive().required()
//       }
//    }

//    const {
//       error
//    } = Joi.validate(req.body, schema)
//    if (error) {
//       return res.status(400).json({
//          message: 'Validation Error',
//          error: error.details[0].message
//       })
//    }
//    if (typeof req.body.price == "number"||typeof req.body.unit_price == "number" && typeof req.body.amount == "number") {
//       if (req.body.action == 'buy') {
//          let pair = req.body.pair.split("_")
//          let baseCurrency = pair[1]
//          let actionCurrency = pair[0]
//          if (baseCurrency == req.body.sell_currency && actionCurrency == req.body.buy_currency) {
//             console.log("success")
//          } else {
//             return res.status(400).json({
//                message: 'Incorrect pair'
//             })
//          }
//       }
//       if (req.body.action == 'sell') {
//          let pair = req.body.pair.split("_")
//          let baseCurrency = pair[1]
//          let actionCurrency = pair[0]
//          if (baseCurrency == req.body.buy_currency && actionCurrency == req.body.sell_currency) {
//             console.log("success")
//          } else {
//             return res.status(400).json({
//                message: 'Incorrect pair'
//             })
//          }
//       }
//       next()
//    } else {
//       return res.status(400).json({
//          message: 'Amount and Unit price must be decimal'
//       })
//    }
// }


// EXPORT UTILITY FUNCTIONS
module.exports = {
   validationParams,
   checkBalance,
   checkTradePassword,
   checkProMarketPice,
   marketOrdersCheck,
};
