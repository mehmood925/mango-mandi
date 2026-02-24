// IMPORT FILES
const utils = require("./utils");
const ref = require("../enums/keyWordsEnum")
const redisQueries = require("./redisQueries");
const redisKeys = require("../enums/redisKeysEnum")
const responseMessage = require("../enums/ResponseMessagesEnum")


// VARIABLES
var sellPairMatch
var buyPairMatch
let key
let ctrlRecu
let returnObject

// FUNCTIONS

async function match(matchobj) {
   try {
      if (matchobj.action == ref.action_buy) {
         // THE FOLLOWING LINE POPS THE SELL ORDER WITH MINIMUM UNIT PERICE FROM SORTED SET SELL:ETH_BTC TO MATCH WITH BUY ORDER
         sellPairMatch = await redisQueries.getbuyDataTest(ref.sellColon + matchobj.pair);
         if (sellPairMatch != null) {
            // THE FOLLOWING LINE PARSES THE POPED SELL ORDER INTO OBJECT WHICH IS NECESSARY AS REDIS SORTED SETS HOLDS THE DATA IN STRINGIFY FORM
            let getvalueObj = JSON.parse(sellPairMatch[0]);
            // IF BUY ORDER'S UNIT PRICE IS GREATER THAN OR EQUAL TO THE SELL ORDER'S UNIT PRICE
            if (Number(matchobj.unit_price) >= Number(getvalueObj.unit_price)) {
               // THE FOLLOWING LINE IS CONSTRUCTION OF REDIS KEY NAME
               key = ref.buyColon + matchobj.pair;
               // THE FOLLOWING LINE REMOVES THE BUY ORDER AFTER STRINGIFYING IT FROM THE SORTED SET
               ctrlRecu = await redisQueries.remove(key, JSON.stringify(matchobj)); // CTRLRECU IS VARIABLE USED TO PREVENT THE CODE FROM STOPPING IF BUY ORDER HAS ALREADY BEEN REMOVED BY SOME SELL ORDER FOR MATCH
               if (Number(ctrlRecu) == 0) { // IF BUY ORDER CANNOT BE REMOVED, IT MEANS IT HAS ALREADY BEEN REMOVED BY SOME SELL ORDER FOR MATCHING
                  redisQueries.addData(ref.sellColon + getvalueObj.pair, getvalueObj.unit_price, getvalueObj); // ADDS THE POPPED SELL ORDER BACK TO ITS ORIGINAL PLACE
                  match(getvalueObj); // SENDS SELL ORDER FOR MATCH
                  return;
               }
               // IF BUY ORDER IS REMOVED SUCCESSFULLY, BY NOW, BOTH BUY AND SELL ORDERS HAVE VEEN REMOVED FROM REDIS SORTED SETS
               if (Number(matchobj.amount) == Number(getvalueObj.amount)) { // IF BOTH ORDERS HAVE EQUAL AMOUNT
                  //THE FOLLOWING TWO LINES WILL REMOVE THE BUY ORDER AND SELL ORDER FROM SORTED SET
                  //redisQueries.removeData(ref.buyColon + matchobj.pair, matchobj); 
                  //redisQueries.removeData(ref.sellColon + getvalueObj.pair, getvalueObj);
                  // THE FOLLOWING IS TRADE FUNCTION. IT TAKES MAKER, TAKER, HIGHEST AMOUNT AND HIGHEST PRICE
                  utils.trading(getvalueObj, matchobj, Number(matchobj.amount), Number(matchobj.unit_price));
                  matchobj.status = ref.status_complete
                  getvalueObj.status = ref.status_complete;
                  matchobj.filled_amount = getvalueObj.filled_amount = Number(matchobj.amount);
                  matchobj.amount = getvalueObj.amount = 0;
                  // ADD THE BUY ORDERS IN REDIS UPDATEORDER
                  redisQueries.addDataCron(redisKeys.updateOrder, matchobj);
                  redisQueries.addDataCron(redisKeys.updateOrder, getvalueObj);
                  // DOCUMENT FOR RESPONSE FOR TESTING PURPOSES
                  returnObject = {
                     orderStatus: matchobj.status,
                     orderAmount: matchobj.amount,
                     orderFilledAmount: matchobj.filled_amount,
                     crossOrderStatus: getvalueObj.status,
                     crossOrderAmount: getvalueObj.amount,
                     crossOrderFilledAmount: getvalueObj.filled_amount,
                  }
                  utils.createLogsFile(getvalueObj, matchobj, matchobj.created_at)
                  return returnObject;
               }
               if (Number(matchobj.amount) > Number(getvalueObj.amount)) { // IF BUY ORDER AMOUNT IS GREATER THEN SELL ORDER AMOUNT
                  //THESE TWO LINES WILL REMOVE THE BUY ORDER AND SELL ORDER FROM SORTED SET
                  redisQueries.removeData(ref.buyColon + matchobj.pair, matchobj);
                  redisQueries.removeData(ref.sellColon + getvalueObj.pair, getvalueObj);
                  matchobj.status = ref.status_partial_filled
                  getvalueObj.status = ref.status_complete;
                  matchobj.filled_amount = Number(matchobj.filled_amount) + Number(getvalueObj.amount);
                  getvalueObj.filled_amount = Number(getvalueObj.amount) + Number(getvalueObj.filled_amount);
                  matchobj.amount = Number(matchobj.amount) - Number(getvalueObj.amount);
                  // FOLLOWING LINE ADDS THE REMAINING BUY ORDER AGAIN IN REDIS ORDER SORTED SET
                  redisQueries.addData(ref.buyColon + matchobj.pair, matchobj.unit_price, matchobj);
                  // THIS IS TRADE FUNCTION. IT TAKES MAKER, TAKER, HIGHEST AMOUNT AND HIGHEST PRICE
                  utils.trading(getvalueObj, matchobj, Number(getvalueObj.amount), Number(matchobj.unit_price));
                  getvalueObj.amount = 0;
                  // ADD THE BOTH ORDERS IN REDIS UPDATEORDER
                  redisQueries.addDataCron(redisKeys.updateOrder, matchobj);
                  redisQueries.addDataCron(redisKeys.updateOrder, getvalueObj);
                  // DOCUMENT FOR RESPONSE FOR TESTING PURPOSES
                  returnObject = {
                     orderStatus: matchobj.status,
                     orderAmount: matchobj.amount,
                     orderFilledAmount: matchobj.filled_amount,
                     crossOrderStatus: getvalueObj.status,
                     crossOrderAmount: getvalueObj.amount,
                     crossOrderFilledAmount: getvalueObj.filled_amount,
                  }
                  utils.createLogsFile(getvalueObj, matchobj, matchobj.created_at)
                  await match(matchobj); // REMAINING BUY ORDER AGAIN SENT FOR MATCH
                  return returnObject;
               }
               if (Number(matchobj.amount) < Number(getvalueObj.amount)) { // IF BUY ORDER AMOUNT IS LESS THEN SELL ORDER AMOUNT
                  // THIS LINE WILL REMOVE THE SELL ORDER FROM SORTED SET
                  redisQueries.removeData(ref.buyColon + matchobj.pair, matchobj);
                  redisQueries.removeData(ref.sellColon + getvalueObj.pair, getvalueObj);
                  matchobj.status = ref.status_complete
                  getvalueObj.status = ref.status_partial_filled
                  matchobj.filled_amount = Number(matchobj.filled_amount) + Number(matchobj.amount);
                  getvalueObj.filled_amount = Number(getvalueObj.filled_amount) + Number(matchobj.amount);
                  getvalueObj.amount = Number(getvalueObj.amount) - Number(matchobj.amount);
                  // FOLLOWING LINE ADDS THE REMAINING SELL ORDER AGAIN IN REDIS ORDER SORTED SET
                  redisQueries.addData(ref.sellColon + getvalueObj.pair, getvalueObj.unit_price, getvalueObj);
                  // THIS IS TRADE FUNCTION. IT TAKES MAKER, TAKER, HIGHEST AMOUNT AND HIGHEST PRICE
                  utils.trading(getvalueObj, matchobj, Number(matchobj.amount), Number(matchobj.unit_price));
                  matchobj.amount = 0;
                  // ADD THE BOTH ORDERS IN REDIS UPDATEORDER
                  redisQueries.addDataCron(redisKeys.updateOrder, getvalueObj);
                  redisQueries.addDataCron(redisKeys.updateOrder, matchobj);
                  // DOCUMENT FOR RESPONSE FOR TESTING PURPOSES
                  returnObject = {
                     orderStatus: matchobj.status,
                     orderAmount: matchobj.amount,
                     orderFilledAmount: matchobj.filled_amount,
                     crossOrderStatus: getvalueObj.status,
                     crossOrderAmount: getvalueObj.amount,
                     crossOrderFilledAmount: getvalueObj.filled_amount,
                  }
                  utils.createLogsFile(getvalueObj, matchobj, matchobj.created_at)
                  await match(getvalueObj); // REMAINING SELL ORDER AGAIN SENT FOR MATCH
                  return returnObject;
               }
            } else {
               // IF PRICE DOES NOT MATCH, THEN BOTH ORDERS ARE ADDED BACK TO THEIR ORIGINAL PLACES. IF ALREADY PRESENT, THEY WONT GET DUPLICATED. INSTEAD THEY WILL JUST BE REPLACED AS SORTED SET DOES NOT HOLD DUPLICARTED OBJECTS 
               //   redisQueries.addData(matchobj.buyColon + matchobj.pair, matchobj.unit_price, matchobj);
               redisQueries.addData(ref.sellColon + matchobj.pair, getvalueObj.unit_price, getvalueObj);
               return;
            }
         } else // IF NO SELL ORDER IS POPPED FROM SELL SORTED SET, THEN RESPONSE MESSAGE IS SENT TO CLIENT
            return {
               Message: responseMessage.NoOrdersToMatchYetWaiting
            };
      }
      if (matchobj.action == ref.action_sell) { // IF IT IS SELL ORDER
         // POPS THE BUY ORDER WITH MAXIMUM UNIT PERICE FROM SORTED SET BUY:ETH_BTC TO MATCH WITH SELL ORDER
         buyPairMatch = await redisQueries.getsellDataTest(ref.buyColon + matchobj.pair);
         if (buyPairMatch != null) {
            // THE FLLOWING LINE PARSES THE POPED BUY ORDER INTO OBJECT WHICH IS NECESSARY AS REDIS SORTED SETS HOLDS THE DATA IN STRINGIFY FORM
            let getvalueObj = JSON.parse(buyPairMatch[0]);
            // IF SELL ORDER'S UNIT PRICE IS LESS THAN OR EQUAL TO THE BUY ORDER'S UNIT PRICE
            if (Number(matchobj.unit_price) <= Number(getvalueObj.unit_price)) {
               // THE FOLLOWING LINE IS THE CONSTRUCTION OF REDIS KEY NAME
               key = ref.sellColon + matchobj.pair;
               ctrlRecu = await redisQueries.remove(key, JSON.stringify(matchobj)); // CTRLRECU IS VARIABLE USED TO PREVENT THE CODE FROM STOPPING IF SELL ORDER HAS ALREADY BEEN REMOVED BY SOME BUY ORDER FOR MATCH
               if (Number(ctrlRecu) == 0) { // IF SELL ORDER CANNOT BE REMOVED, IT MEANS IT HAS ALREADY BEEN REMOVED BY SOME BUY ORDER FOR MATCHING
                  redisQueries.addData(ref.buyColon + matchobj.pair, getvalueObj.unit_price, getvalueObj); // ADDS THE POPPED BUY ORDER BACK TO ITS ORIGINAL PLACE
                  match(getvalueObj); // SENDS BUY ORDER FOR MATCH
                  return;
               }
               // IF SELL ORDER IS REMOVED SUCCESSFULLY, BY NOW, BOTH BUY AND SELL ORDERS HAVE VEEN REMOVED FROM REDIS SORTED SETS
               if (Number(matchobj.amount) == Number(getvalueObj.amount)) { // IF BOTH ORDERS HAVE EQUAL AMOUNT
                  //THESE TWO LINES WILL REMOVE THE BUY ORDER AND SELL ORDER FROM SORTED SET
                  //redisQueries.removeData(ref.sellColon + matchobj.pair, matchobj);
                  //redisQueries.removeData(ref.buyColon + getvalueObj.pair, getvalueObj);
                  // THIS IS TRADE FUNCTION. IT TAKES MAKER, TAKER, HIGHEST AMOUNT AND HIGHEST PRICE
                  utils.trading(getvalueObj, matchobj, Number(matchobj.amount), Number(getvalueObj.unit_price));
                  matchobj.status = ref.status_complete
                  getvalueObj.status = ref.status_complete
                  matchobj.filled_amount = getvalueObj.filled_amount = Number(matchobj.amount);
                  matchobj.amount = getvalueObj.amount = 0;
                  // ADD THE BOTH ORDERS IN REDIS UPDATEORDER
                  redisQueries.addDataCron(redisKeys.updateOrder, matchobj);
                  redisQueries.addDataCron(redisKeys.updateOrder, getvalueObj);
                  // DOCUMENT FOR RESPONSE FOR TESTING PURPOSES
                  returnObject = {
                     orderStatus: matchobj.status,
                     orderAmount: matchobj.amount,
                     orderFilledAmount: matchobj.filled_amount,
                     crossOrderStatus: getvalueObj.status,
                     crossOrderAmount: getvalueObj.amount,
                     crossOrderFilledAmount: getvalueObj.filled_amount,
                  }
                  utils.createLogsFile(getvalueObj, matchobj, matchobj.created_at)
                  return returnObject;
               }
               if (Number(matchobj.amount) > Number(getvalueObj.amount)) { // IF SELL ORDER AMOUNT IS GREATER THEN BUY ORDER AMOUNT
                  //THESE TWO LINES WILL REMOVE THE BUY ORDER AND SELL ORDER FROM SORTED SET
                  redisQueries.removeData(ref.sellColon + matchobj.pair, matchobj);
                  redisQueries.removeData(ref.buyColon + getvalueObj.pair, getvalueObj);
                  // THIS IS TRADE FUNCTION. IT TAKES MAKER, TAKER, HIGHEST AMOUNT AND HIGHEST PRICE
                  utils.trading(getvalueObj, matchobj, Number(getvalueObj.amount), Number(getvalueObj.unit_price));
                  matchobj.status = ref.status_partial_filled
                  getvalueObj.status = ref.status_complete
                  matchobj.filled_amount = Number(matchobj.filled_amount) + Number(getvalueObj.amount);
                  getvalueObj.filled_amount = Number(getvalueObj.filled_amount) + Number(getvalueObj.amount);
                  matchobj.amount = Number(matchobj.amount) - Number(getvalueObj.amount);
                  // FOLLOWING LINE ADDS THE REMAINING SELL ORDER AGAIN IN REDIS ORDER SORTED SET
                  redisQueries.addData(ref.sellColon + matchobj.pair, matchobj.unit_price, matchobj);
                  getvalueObj.amount = 0;
                  // ADD THE BOTH ORDERS IN REDIS UPDATEORDER
                  redisQueries.addDataCron(redisKeys.updateOrder, matchobj);
                  redisQueries.addDataCron(redisKeys.updateOrder, getvalueObj);
                  // DOCUMENT FOR RESPONSE FOR TESTING PURPOSES
                  returnObject = {
                     orderStatus: matchobj.status,
                     orderAmount: matchobj.amount,
                     orderFilledAmount: matchobj.filled_amount,
                     crossOrderStatus: getvalueObj.status,
                     crossOrderAmount: getvalueObj.amount,
                     crossOrderFilledAmount: getvalueObj.filled_amount,
                  }
                  utils.createLogsFile(getvalueObj, matchobj, matchobj.created_at)
                  await match(matchobj); // REMAINING SELL ORDER AGAIN SENT FOR MATCH
                  return returnObject
               }
               if (Number(matchobj.amount) < Number(getvalueObj.amount)) { // IF SELL ORDER AMOUNT IS LESS THEN BUY ORDER AMOUNT
                  // THESE TWO LINES WILL REMOVE THE BUY ORDER AND SELL ORDER FROM SORTED SET
                  redisQueries.removeData(ref.sellColon + matchobj.pair, matchobj);
                  redisQueries.removeData(ref.buyColon + getvalueObj.pair, getvalueObj);
                  matchobj.status = ref.status_complete
                  getvalueObj.status = ref.status_partial_filled
                  matchobj.filled_amount = Number(matchobj.filled_amount) + Number(matchobj.amount);
                  getvalueObj.filled_amount = Number(getvalueObj.filled_amount) + Number(matchobj.amount);
                  getvalueObj.amount = Number(getvalueObj.amount) - Number(matchobj.amount);
                  // FOLLOWING LINE ADDS THE REMAINING BUY ORDER AGAIN IN REDIS ORDER SORTED SET
                  redisQueries.addData(ref.buyColon + getvalueObj.pair, getvalueObj.unit_price, getvalueObj);
                  // THIS IS TRADE FUNCTION. IT TAKES MAKER, TAKER, HIGHEST AMOUNT AND HIGHEST PRICE
                  utils.trading(getvalueObj, matchobj, Number(matchobj.amount), Number(getvalueObj.unit_price)); // THIS IS TRADE FUNCTION. IT TAKES MAKER, TAKER, HIGHEST AMOUNT AND HIGHEST PRICE
                  matchobj.amount = 0;
                  // ADD THE BOTH ORDERS IN REDIS UPDATEORDER
                  redisQueries.addDataCron(redisKeys.updateOrder, getvalueObj);
                  redisQueries.addDataCron(redisKeys.updateOrder, matchobj);
                  // DOCUMENT FOR RESPONSE FOR TESTING PURPOSES
                  returnObject = {
                     orderStatus: matchobj.status,
                     orderAmount: matchobj.amount,
                     orderFilledAmount: matchobj.filled_amount,
                     crossOrderStatus: getvalueObj.status,
                     crossOrderAmount: getvalueObj.amount,
                     crossOrderFilledAmount: getvalueObj.filled_amount,
                  }
                  utils.createLogsFile(getvalueObj, matchobj, matchobj.created_at)
                  await match(getvalueObj); // REMAINING BUY ORDER AGAIN SENT FOR MATCH
                  return returnObject;
               }
            } else {
               // IF PRICE DOES NOT MATCH, THEN BOTH ORDERS ARE ADDED BACK TO THEIR ORIGINAL PLACES. IF ALREADY PRESENT, THEY WONT GET DUPLICATED. INSTEAD THEY WILL JUST BE REPLACED AS SORTED SET DOES NOT HOLD DUPLICARTED OBJECTS 
               //   redisQueries.addData(matchobj.sellColon + matchobj.pair, matchobj.unit_price, matchobj);
               redisQueries.addData(ref.buyColon + matchobj.pair, getvalueObj.unit_price, getvalueObj);
               return;
            }
         } else // IF NO BUY ORDER IS POPPED FROM BUY SORTED SET, THEN RESPONSE MESSAGE IS SENT TO CLIENT
            return {
               Message: responseMessage.NoOrdersToMatchYetWaiting
            };
      } else
         console.log("ERROR LOG  =====================================================>  MATCHING.JS ORDER IS NEITHER BUY NOR SELL")
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  MATCHING.JS CATCH BLOCK")
      console.log("ERROR LOG  ====> ", error.message)
   }
}

// EXPORT FUNCTION
module.exports = {
   match
};
