// IMPORT FILES
const redis = require("../server.js")
const key = require("../enums/keyWordsEnum")
// IMPORT LIBRARIES
const Redis = require("ioredis");

// CLASS FUNCTIONS
class redisQueries {

   // static async getDatabuy(arr) { // THIS FUNCTION RETURNS THE SORTED SET ELEMENTS
   //    let result = await redis.client.zrange(arr, 0, -1)
   //    if (result) return result
   //    else return null
   // }

   // static async getDatasell(arr) { // THIS FUNCTION RETURNS THE SORTED SET ELEMENTS IN REVERSE ORDER
   //    let result = await redis.client.zrevrange(arr, 0, -1)
   //    if (result) return result
   //    else return null
   // }

   static async getbuyDataTest(arr) { // THIS FUNCTION RETURNS THE MINIMUM SCORE ELEMENT FROM SORTED SET
      let result = await redis.client.zpopmin(arr)
      if (result) {
         if (result.length > 0)
            return result
      } else return null
   }

   static async getsellDataTest(arr) { // THIS FUNCTION RETURNS THE MAXIMUM SCORE ELEMENT FROM SORTED SET
      let result = await redis.client.zpopmax(arr)
      if (result) {
         if (result.length > 0)
            return result
      } else return null
   }

   static removeData(arr, objstring) { // THIS FUNCTION REMOVES THE ELEMENT FROM SORTED SET
      try {
         redis.client.zrem(arr, JSON.stringify(objstring));
      } catch (error) {
         console.log("ERROR LOG  =====================================================>  REDIS REMOVE_DATA")
         console.log("ERROR LOG  ====> ", error.message)
      }
   }

   static addData(arr, unit, dataObj) { // THIS FUNCTION ADDS THE ELEMENT WITH SCORE IN SORTED SET
      try {
         redis.client.zadd(arr, unit, JSON.stringify(dataObj));
      } catch (error) {
         console.log("ERROR LOG  =====================================================>  REDIS ADD_DATA")
         console.log("ERROR LOG  ====> ", error.message)
      }
   }

   static async addDataCron(arr, dataObj) { // THIS FUNCTION PUSHES THE ELEMENT WITH SCORE IN STACK
      let result = await redis.client.rpush(arr, JSON.stringify(dataObj));
      if (result)
         return result
      else return null
   }

   static async remove(key, obj) { // THIS FUNCTION RETURNS 0 OR 1 BASED ON REMOVING THE ELEMENT IN SORTED SET
      let getResult = redis.client.zrem(key, obj);
      if (getResult)
         return getResult
      else
         return null
   }

   static async getDataCron(arr) { // THIS FUNCTION RETURNS ALL ELEMENTS FROM THE STACK
      let getResult = await redis.client.lrange(arr, 0, -1);
      if (getResult)
         return getResult
      else
         return null
   }

   // static async deleteKey(arr) { // THIS 
   //    await redis.client.lrange(arr, 0, -1);
   // }

   static async getScore(key, member) { // THIS FUNCTION RETURNS THE SCORE OF ELEMENT
      let getResult = await redis.client.zscore(key, JSON.stringify(member));
      if (getResult)
         return getResult;
      else
         return null
   }

   static async getallData(arr) { // THIS FUNCTION RETURNS ALL ELEMENTS FROM SORTED SET IN REVERSE ORDER
      let orderResult = [];
      let getResult = await redis.client.zrevrange(arr, 0, -1);
      if (getResult) {
         if (getResult.length > 0) {
            orderResult = getResult;
            return orderResult;
         } else {
            return orderResult;
         }
      } else
         return orderResult
   }

   static async getorderBook(action, pair) { // THIS FUNCTION RETURNS ALL ELEMENTS OF SORTED SET [ORDERS] WHICH MATCH THE ACTION PROVIDED IN REVERSE ORDER
      try {
         let orderMap = new Map();
         let orderBook = [];
         let getResult = await redis.client.zrevrange(action + ":" + pair, 0, -1); // GETS ALL THE ELEMENTS WHICH MATCH THE ACTION
         getResult.forEach((element) => {
            let parseElement = JSON.parse(element); // PARSES EACH ELEMENT
            let orderCheck = orderMap.has(parseElement.unit_price); // CHECKS IF ELEMENT HAS UNIT PRICE
            if (orderCheck == false) { // IF ELEMENT DOES NOT HAVE UNIT PRICE
               let orderObj = {
                  amount: Number(parseElement.amount),
                  filled_amount: Number(parseElement.filled_amount),
                  unit_price: parseElement.unit_price,
                  pair: parseElement.pair,
                  action: parseElement.action,
                  buy_currency: parseElement.buy_currency,
                  sell_currency: parseElement.sell_currency,
                  type: parseElement.type,
               };
               orderMap.set(parseElement.unit_price, orderObj);
            } else { // IF ELEMENT HAS UNIT PRICE
               let orderGet = orderMap.get(parseElement.unit_price);
               let orderObj = {
                  amount: Number(parseElement.amount) + Number(orderGet.amount),
                  filled_amount: Number(parseElement.filled_amount) + Number(orderGet.filled_amount),
                  unit_price: parseElement.unit_price,
                  pair: parseElement.pair,
                  action: parseElement.action,
                  buy_currency: parseElement.buy_currency,
                  sell_currency: parseElement.sell_currency,
                  type: parseElement.order_type,
               };
               orderMap.set(parseElement.unit_price, orderObj);
            }
         });
         orderMap.forEach((value, key) => {
            orderBook.push(value);
         });
         return orderBook;
      } catch (error) {
         console.log("ERROR LOG  =====================================================>  IN REDIS_QUERIES GET_ORDER_BOOK")
         console.log("ERROR LOG  ====> ", error.message)
      }
   }
}

// EXPORT REDIS CLASS
module.exports = redisQueries;
