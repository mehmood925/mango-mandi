"use strict";
// IMPORT FILES
const utilsFunc = require("../../utils/utils");
const Trade = require("../../model/trademodel");
const Orders = require("../../model/ordermodel");
const Wallet = require("../../model/walletmodel");
const socketKeys = require("../../enums/socketKeys");
const redisKeys = require("../../enums/keyWordsEnum");
const redisQueries = require("../../utils/redisQueries");
const socketResponses = require("../../enums/socketResponses");
const responseCode = require("../../enums/ResponseCodesEnum");
const supportedPairsModel = require("../../model/supportedPairs");


// IMPORT LIBRARIES
const {
   ObjectId
} = require("mongodb");


// FUNCTION
exports.register = function (io) {
   // THIS FUNCTION IS CLALED AFTER UPDATING THE WALLET IN DATABASE
   process.on(socketKeys.walletUpdate, (user_id) => {// THIS FUNCTION GETS CALLED EVERYTIME THE COIN IS CHANGED
      walletUpdateByID(io.of(socketKeys.publicNSP), user_id);// THIS FUNCTION EMITS THE BALANCES OF EVERY WALLET THE USER HAS
   });
   // THIS FUNCTION IS CALLED WHEN AN ORDER IS PLACED
   process.on(socketKeys.orderPlace, (docsObj) => {
      //console.log("ORDER PLACE")
      walletUpdateByID(io.of(socketKeys.publicNSP), docsObj.user_id);// THIS FUNCTION EMITS THE BALANCES OF EVERY WALLET THE USER HAS
      openOrdersByID(io.of(socketKeys.publicNSP), docsObj);// THIS FUNCTION EMITS THE OPEN AND PARTIALL FILLED ORDERS OF THE USER
      getOrderBook(io.of(socketKeys.publicNSP), docsObj);// THIS FUNCTION GETS ALL THE ORDERS (BUY OR SELL DEPENDING ON DOCSOBJ)
   });

   // THIS FUNCTION IS CALLED WHEN AN ORDER IS CALNCELLED
   process.on(socketKeys.orderCancel, (docsObj) => {
      //console.log("ORDER CANCEL")
      walletUpdateByID(io.of(socketKeys.publicNSP), docsObj.user_id);// THIS FUNCTION EMITS THE BALANCES OF EVERY WALLET THE USER HAS
      if (docsObj.action == redisKeys.action_buy) {
         // IF THE CANCELLED ORDER IS BUY ORDER
         publicBuyOrderBook(io.of(socketKeys.publicNSP), docsObj.pair);// THIS FUNCTION EMITS THE PUBLIC ORDER BOOK OR BUY ORDERS
      } else {
         // IF THE CANCELLED ORDER IS SELL ORDER
         publicSellOrderBook(io.of(socketKeys.publicNSP), docsObj.pair);// THIS FUNCTION EMITS THE PUBLIC ORDER BOOK OR SELL ORDERS
      }
   });

   // THIS FUNCTION IS CALLED WHEN A TRANSACTION IS MADE
   process.on(socketKeys.trades, (docsObj) => {
      //console.log("TRADE")
      getOrderBookbyTrade(io.of(socketKeys.publicNSP), docsObj)// THIS FUNCTION GETS ALL THE BUY AND SELL ORDERS FROM REDIS AND EMITS
      openOrdersByIDTrades(io.of(socketKeys.publicNSP), docsObj.currency_pair, docsObj.maker_id)// THIS FUNCTION RETURNS THE OPEN OR PARTIAL FILLED ORDERS OF CURRENT USER AS MAKER FROM REDIS
      openOrdersByIDTrades(io.of(socketKeys.publicNSP), docsObj.currency_pair, docsObj.taker_id)// THIS FUNCTION RETURNS THE OPEN OR PARTIAL FILLED ORDERS OF CURRENT USER AS TAKER FROM REDIS
      getLatestTrade(io.of(socketKeys.publicNSP),docsObj)// THIS FUNCTION GETS THE LAST 10 TRADES MADE OF THE PROVIDED PAIR AND EMITS
      // tradeByID(io.of(socketKeys.publicNSP), docsObj);
      redisTradeById(io.of(socketKeys.publicNSP), docsObj)// THIS FUNCTION GETS THE LAST 10 TRADES OF CURRENT USER WHICH WERE MADE OF THE PROVIDED PAIR AND EMITS
   });

   //MARKET-INFO ----------- THIS EVENT GETS EMITT EVERYTIME ORDER CRON JOB IS COMPLETED AND IT UPDATES THE SIDE BAR INFORMATION OF CURRENCY
   process.on(socketKeys.market_info_emit, async (masterCoin) => {
      try {
         // THIS FUNCTION GETS THE CURRENCY INFORMATION
         // GETS THE PROVIDED BASE COIN AND GETS ALL THE ORDERS AND TRADES WHICH HAVE BASE COIN PROVIDED BY THE INPUT
         // IT GETS TOTAL AMOUNT OF ALL ORDERS OF EACH CURRENCY PAIR SEPERATELY
         // IT GETS THE TOTAL AMOUNT OF TRADE MADE IN LAST 24 HOURS OF EACH CURRENCY PAIR
         // IT GETS THE MAXIMUM AND MINIMUM PRICES OF TRADES MADE IN LAST 24 HOURS OF EACH CURRENCY PAIR


         // VARIABLES
         var res = {};
         let orderResults1, orderResults, tradeResults, lastTradeResult, newTradeResults, supportedPairs
         var marketInfo = [];
         var info = [];
         let obj = {};
         var date1 = new Date(); // CURRENT DATE
         var date2 = new Date(); // CURRENT DATE
         var regExpression = ""; // REGULAR EXPRESSION TO FIND CURRENCY PAIR ENDING WITH THE COIN PROVIDED
         // IF MASTER COIN IS NOT PROVIDEDE, THEN REGEX IS SET TO EMPTY STRING
         if (!masterCoin) {
            regExpression = "";
         } else {// IF MASTER COIN IS PROVIDED, SETS THE REGEX
            regExpression = masterCoin + "$";
         }
         date1.setDate(date1.getDate() - 1);// SETS THE PAST 24 HOURS MARK
         date2.setDate(date2.getDate() - 2);// SETS THE PAST 48 HOURS MARK
         
         const orderFacet = await Orders.aggregate([{// USES FACET FOR SGETTING MULTIPLE AGGREGATES FOR ORDER COLLECTION
            $facet: {
               // IT GETS DOCUMENTS OF ALL PAIRS ENDING WITH MASTER COIN AND THE TOTAL AMOUNT OF THOST PAIRS ----------------------------------------------------------------IN CHANGES ARE NEEDED, THEY ARE NEEDED HERE----------------------
               "orderResults1": [{
                     $match: {
                        pair: {
                           $regex: regExpression
                        },
                        $or: [{
                           status: socketKeys.open
                        }, {
                           status: socketKeys.partial_filled
                        }, {
                           status: socketKeys.complete
                        }]
                     }
                  },
                  {
                     $group: {
                        _id: "$pair",
                        volume: {
                           $sum: "$amount"
                        }
                     }
                  }
               ],
               
               
               // IT GETS DOCUMENTS OF ALL PAIRS ENDING WITH MASTER COIN AND THE TOTAL AMOUNT OF THOST PAIRS WHICH WERE MADE IN PAST 24 HOURS 
               "orderResults": [{
                     $match: {
                        pair: {
                           $regex: regExpression
                        },
                        created_at: {
                           $gte: date1
                        },
                        $or: [{
                           status: socketKeys.open
                        }, {
                           status: socketKeys.partial_filled
                        }, {
                           status: socketKeys.complete
                        }]
                     },
                  },
                  {
                     $group: {
                        _id: "$pair",
                        volume24Hour: {// PAST 24 HOURS VOLUME
                           $sum: "$amount"
                        }
                     }
                  },
               ]
            }
         }])

         
         // FACET FOR TRADE COLLECTION AS FACET ONLY WORKS FOR SINGLE COLELCTION
         const tradeFacet = await Trade.aggregate([{
            $facet: {
               // IT GETS DOCUMENTS OF ALL TRADES MADE IN PAST 24 HOURS HAVING PAIR ENDING WITH MASTER COIN AND GETS THE MINIMUM AND MAXIMUM PRICES AND LAST TRADE PRICE
               "tradeResults": [{
                     $match: {
                        currency_pair: {
                           $regex: regExpression
                        },
                        created_at: {
                           $gte: date1
                        }
                     }
                  },
                  {
                     $sort: {
                        _id: -1
                     }
                  },
                  {
                     $group: {
                        _id: "$currency_pair",
                        high24Hour: {
                           $max: "$price"
                        },
                        low24Hour: {
                           $min: "$price"
                        },
                        price: {
                           $first: "$price"
                        }
                     }
                  }
               ],


               // IT GETS DOCUMENTS OF ALL TRADES MADE IN BETWEEN PAST 48 HOURS AND PAST 24 HOURS HAVING PAIR ENDING WITH MASTER COIN AND GETS THE MINIMUM AND MAXIMUM PRICES AND LAST TRADE PRICE
               "lastTradeResults": [{
                     $match: {
                        currency_pair: {
                           $regex: regExpression,
                        },
                        $and: [{
                              created_at: {
                                 $gte: date2,
                              },
                           },
                           {
                              created_at: {
                                 $lte: date1,
                              },
                           },
                        ],
                     },
                  },
                  {
                     $sort: {
                        _id: -1,
                     },
                  },
                  {
                     $group: {
                        _id: "$currency_pair",
                        high24Hour: {
                           $max: "$price",
                        },
                        low24Hour: {
                           $min: "$price",
                        },
                        price: {
                           $first: "$price",
                        },
                     },
                  }
               ],
               
               
               // IT GETS DOCUMENTS FROM MONGODB OF ALL TRADES IN DESCENDING ORDER HAVING PAIR ENDING WITH MASTER COIN AND GETS THE LAST TRADE PRICE
               "newTradeResults": [{
                     $match: {
                        currency_pair: {
                           $regex: regExpression
                        }
                     }
                  },
                  {
                     $sort: {
                        _id: -1
                     }
                  },
                  {
                     $group: {
                        _id: "$currency_pair",
                        price: {
                           $first: "$price"
                        }
                     }
                  }
               ]
            }
         }])
         
         
         // ASSIGNING VALUES
         orderResults1 = orderFacet[0].orderResults1
         orderResults = orderFacet[0].orderResults
         tradeResults = tradeFacet[0].tradeResults
         lastTradeResult = tradeFacet[0].lastTradeResults
         newTradeResults = tradeFacet[0].newTradeResults
         supportedPairs = await supportedPairsModel.find({
            pair: {
               $regex: regExpression
            }
         })
         info = [];
         obj = {};
         if (orderResults1.length != 0) {
            
            // THIS FOR LOOP GETS THE CURRENCY PAIR, PAIR TYPE AND ITS VOLUME IF IT IS IN SUPPORTED PAIR LIST
            for (var j = 0; j < supportedPairs.length; j++) {
               obj = {};
               for (var i = 0; i < orderResults1.length; i++) {// CHECK FOR SUPPORTED PAIR SUPPORT
                  if (supportedPairs[j].pair == orderResults1[i]._id) {
                     obj._id = supportedPairs[j].pair;
                     obj.pairType = supportedPairs[j].pair;
                     obj.volume = orderResults1[i].volume;
                     i = orderResults1.length + 2; // THIS LINE CAUSES LOOP TO BREAK. IT MEANS IF PAIR IS IN SUPPORTED PAIRS ARRAY, THEN IT DOES ASSIGN THE VALUES AND BREAKS THE LOOP
                  }
                  if (i < orderResults1.length) {
                     obj._id = supportedPairs[j].pair;
                     obj.pairType = supportedPairs[j].pair;
                     obj.volume = 0.0; // IF SUPPORTED PAIRS DOES NOT INCLUDES THE CURRENT PAIR, THEN SET THE VOLUME TO 0
                  }
               }
               info.push(obj);// THE DATA GETS PUSHED IN INFO IN EITHER CASES
            }

            if (orderResults.length != 0) {
               // WORKING ON VOLUME BETWEEN PAST 48 HOURS MARK AND PAST 24 HOURS MARK OF CURRENT PAIR
               for (var i = 0; i < info.length; i++) {
                  for (var j = 0; j < orderResults.length; j++) {
                     if (info[i].pair == orderResults[j]._id) {
                        info[i].volume24Hour = orderResults[j].volume24Hour;
                        j = orderResults.length + 2;
                     }
                     if (j < orderResults.length) {
                        info[i].volume24Hour = 0.0;
                     }
                  }
               }
            } else {
               for (var i = 0; i < info.length; i++) {
                  info[i].volume24Hour = 0.0;
               }
            }

            if (newTradeResults.length != 0) {
               // GETTING PRICE OF COIN PAIR
               for (var i = 0; i < info.length; i++) {
                  for (var j = 0; j < newTradeResults.length; j++) {
                     if (info[i].pairType == newTradeResults[j]._id) {
                        info[i].price = newTradeResults[j].price;
                        j = newTradeResults.length + 1;
                     }
                     if (j < newTradeResults.length) {
                        info[i].price = 0.0;
                     }
                  }
               }
            } else {
               for (var i = 0; i < info.length; i++) {
                  info[i]["price"] = 0.0;
               }
            }

            if (tradeResults.length != 0) {
               // GETTING HIGH AND LOW PRICE OF CURRENT PAIR IN PAST 24 HOUR MARK
               for (var i = 0; i < info.length; i++) {
                  for (var j = 0; j < tradeResults.length; j++) {
                     if (info[i].pairType == tradeResults[j]._id) {
                        info[i].high24Hour = tradeResults[j].high24Hour;
                        info[i].low24Hour = tradeResults[j].low24Hour;
                        j = tradeResults.length + 2;
                     }
                     if (j < tradeResults.length) {
                        info[i].high24Hour = 0.0;
                        info[i].low24Hour = 0.0;
                     }
                  }
               }
            } else {
               for (var i = 0; i < info.length; i++) {
                  info[i].high24Hour = 0.0;
                  info[i].low24Hour = 0.0;
               }
            }

            for (var i = 0; i < info.length; i++) {
               //getting buy and sell currency and making slash(/) coin pair
               let re = new RegExp("_|/");
               let ch = info[i].pairType.split(re);
               info[i].fromSymbol = ch[1];
               info[i].toSymbol = ch[0];
               info[i].pairSlash = ch[0] + "/" + ch[1];
            }

            var prices = [];
            supportedPairs.forEach(function (pair) {
               //GETTING CURRENT PRICE 
               if (tradeResults.length != 0) {
                  obj = {};
                  for (var i = 0; i < tradeResults.length; i++) {
                     if (pair.pair == tradeResults[i]._id) {
                        obj.pairType = pair.pair;
                        obj.currentPrice = tradeResults[i].price;
                        i = tradeResults.length + 2;
                     }
                     if (i < tradeResults.length) {
                        obj.pairType = pair.pair;
                        obj.currentPrice = 0.0;
                     }
                  }
                  prices.push(obj);
               } else {
                  obj = {};
                  obj.pairType = pair.pair;
                  obj.currentPrice = 0.0;
                  prices.push(obj);
               }
            });

            for (var j = 0; j < prices.length; j++) {
               if (lastTradeResult.length != 0) {
                  //GETTING LAST PRICE OF A SPECIFIC COIN PAIR
                  for (var i = 0; i < lastTradeResult.length; i++) {
                     if (prices[j].pairType == lastTradeResult[i]._id) {
                        prices[j].lastPrice = lastTradeResult[i].price;
                        i = lastTradeResult.length + 2;
                     }
                     if (i < lastTradeResult.length) {
                        prices[j].lastPrice = 0;
                     }
                  }
               } else {
                  prices[j].lastPrice = 0;
               }
            }
            
            //GETTING DAY CHANGE PERCENT OF A COIN PAIR
            for (var i = 0; i < info.length; i++) {
               for (var j = 0; j < prices.length; j++) {
                  if (info[i]._id == prices[j].pairType) {
                     info[i].change24Hour = prices[j].currentPrice - prices[j].lastPrice;
                     info[i].percentChange = (info[i].change24Hour / prices[j].currentPrice) * 100;
                     if (!info[i].percentChange) {
                        info[i].percentChange = 0;
                     }

                     j = prices.length + 2;
                  }

                  if (j < prices.length) {
                     info[i].change24Hour = 0;
                     info[i].percentChange = 0;
                  }
               }
            }
         } else {
            //IF WE GET NO ORDERS FROM MONGODB THEN ALL THESE FIELDS SHOULD BE NULL OR 0.
            for (var i = 0; i < supportedPairs.length; i++) {
               let re = new RegExp("_|/");
               let ch = supportedPairs[i].pair.split(re);
               info.push({
                  _id: supportedPairs[i].pair,
                  change24Hour: 0.0,
                  fromSymbol: ch[1],
                  high24Hour: 0.0,
                  low24Hour: 0.0,
                  pairType: supportedPairs[i].pair,
                  percentChange: 0.0,
                  price: 0.0,
                  toSymbol: ch[0],
                  volume: 0.0,
                  volume24Hour: 0.0,
                  pairSlash: ch[0] + "/" + ch[1],
               });
            }
         }
         res.code = responseCode.SUCCESS;
         res.msg = socketResponses._24HourMarketInfo;
         res.data = {
            market: info,
         };
         //EMITTING THOSE RESULTS IN PUBLIC NSP AND TO THOSE WHO HAS JOINED "MARKET-INFO-DETAILS" ROOM
         //console.log("EMIT market-info")
         io.of(socketKeys.publicNSP).to(socketKeys.market_info_details).emit(socketKeys.market_info, res);

      } catch (error) {
         res.code = responseCode.INTERNALSERVERERROR;
         res.trades = [];
         //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS MARKET_INFO CATCH BLOCK")
         //console.log("ERROR LOG  ====> ", error.message)
         io.of(socketKeys.publicNSP).to(socketKeys.market_info_details).emit(socketKeys.market_info, res);
      }
   });

   //MARKET-INFO-PAIR ----------- THIS EVENT GETS EMITT EVERYTIME ORDER CRON JOB IS COMPLETED AND IT UPDATES THE WEB PAGE'S HEADER INFORMATION
   process.on(socketKeys.market_info_pair_emit, (pairArray) => {
      let res = {};
      try {
         //CHECKS IF PAIR ARRAY IS VALID OR NOT
         if (pairArray) {
            // THIS FOR LOOP GETS ORDERS OF EACH PAIR AND TAKES OUT THE TOTAL AMOUNTS OF EACH PAIR IN PAST 24 HOURS.
            // GETS THE TRADES OF CURRENT PAIR WHICH WERE MADE IN PAST 24 HOURS AND GROUP THEM BY CURRENCY PAIR WITH MAX PRICE AND MINIMUM PRICE
            // GETS THE MINIMUM PRICE AND MAXIMUM PRICE OF TRADES IN PAST 24 HOURS MARK OF CURRENT PAIR AND ALSO THE LAST TRADE PRICE
            // GETS THE LAST TRADE PRICE AND STARTS CALCULATION OF SETTING THE VARIABLE VALUES AND CREATES A DOCUMENT TO EMIT
            // THEN IT EMITS THE DOCUMENT IN PUBLIC NAMESPACE ROOM => MARKET_INFO_PAIR 
            pairArray.forEach(async (element) => {
               // GETS ORDERS WITH EACH PAIR AND GROUP BY PAIR AND WHOLEDAYTOTAL AS THE SUM OF TOTAL AMOUNT
               let wholeDayVolume = await Orders.aggregate([{
                     $match: {
                        pair: element
                     },
                  },
                  {
                     $group: {
                        _id: "$pair",
                        wholedayTotal: {
                           $sum: "$total_amount"
                        },
                     },
                  },
               ]);
               let lastDay = new Date();  
               // GETS MAX AND MIN PRICE FROM TRADES
               lastDay.setDate(lastDay.getDate() - 1); // SETTING THE PREVIOUS 24 HOURS MARK
               // GETS THE TRADES OF CURRENT PAIR WHICH WERE MADE IN PAST 24 HOURS AND GROUP THEM BY CURRENCY PAIR WITH MAX PRICE AND MINIMUM PRICE
               let currentMaxMin = await Trade.aggregate([{
                     $match: {
                        currency_pair: element,
                        created_at: {
                           $gte: lastDay,
                        },
                     },
                  },
                  {
                     $sort: {
                        _id: -1,
                     },
                  },
                  {
                     $group: {
                        _id: "$currency_pair",
                        high24Hour: {
                           $max: "$price",
                        },
                        low24Hour: {
                           $min: "$price",
                        },
                        price: {
                           $first: "$price",
                        },
                     },
                  },
               ]);

               let prevlastDay = new Date(); // NEW DATE
               prevlastDay.setDate(prevlastDay.getDate() - 1);// SETTING THE PREVIOUS 24 HOURS MARK
               // GETS THE MINIMUM PRICE AND MAXIMUM PRICE OF TRADES IN PAST 24 HOURS MARK OF CURRENT PAIR AND ALSO THE LAST TRADE PRICE
               let prevlastMaxMin = await Trade.aggregate([{
                     $match: {
                        currency_pair: element,
                        $and: [{
                              created_at: {
                                 $gte: prevlastDay,
                              },
                           },
                           {
                              created_at: {
                                 $lte: lastDay,
                              },
                           },
                        ],
                     },
                  },
                  {
                     $sort: {
                        _id: -1,
                     },
                  },
                  {
                     $group: {
                        _id: "$currency_pair",
                        high24Hour: {
                           $max: "$price",
                        },
                        low24Hour: {
                           $min: "$price",
                        },
                        price: {// LLAST TRADE PRICE
                           $first: "$price",
                        },
                     },
                  },
               ]);
               // GETS THE LAST TRADE PRICE
               let lastPrice = await Trade.aggregate([{
                     $match: {
                        currency_pair: element,
                     },
                  },
                  {
                     $sort: {
                        _id: -1,
                     },
                  },
                  {
                     $group: {
                        _id: "$currency_pair",
                        price: {
                           $first: "$price",
                        },
                     },
                  },
               ]);

               // INTIALIZING VARIABLES
               let currentMaxValue;
               let currentMinValue;
               let wholeDaytotalVolume;
               let lastTradePrice;
               let prevlastTradePrice;
               
               // IF MINIMUM AND MAXIMUM PRICES ARE NOT FOUND, SETS MANIMUM AND MINIMUM PRICE TO 0
               if (currentMaxMin.length == 0) {
                  currentMaxValue = 0;
                  currentMinValue = 0;
               } else {// SETS MINIMUM AND MAXIMUM PRICES
                  currentMaxValue = currentMaxMin[0].high24Hour;
                  currentMinValue = currentMaxMin[0].low24Hour;
               }
               
               // IF WHOLE SUM OF AMOUNT IS NOT FOUND, SETS WHOLE DAY AMOUNT TO 0       
               if (wholeDayVolume.length == 0) {
                  wholeDaytotalVolume = 0;       
               } else {// SETS THE WHOLE DAT AMOUNT
                  wholeDaytotalVolume = wholeDayVolume[0].wholedayTotal;
               }
               
               // IF LAST PRICE IS NOT FOUND, SETS LAST PRICE TO 0
               if (lastPrice.length == 0) {
                  lastTradePrice = 0;
               } else {// SETS THE LAST TRADE PRICE
                  lastTradePrice = lastPrice[0].price;
               }

               // IF PREVIOUS LAST MAX MIN IS NOT FOUND, THEN SETS THE PREVIOUS LAST TRADE PRICE TO 0
               if (prevlastMaxMin.length == 0) {
                  prevlastTradePrice = 0;
               } else {// SETS THE PREC=VIOUS LAST TRADE PRICE
                  prevlastTradePrice = prevlastMaxMin[0].price;
               }
               // COMPILES THESE RESULTS AND CREATES A DOCUMENT
               let wholedayChange = lastTradePrice - prevlastTradePrice; // CHANGE IN PRICE
               let perWholedayChange = (wholedayChange / lastTradePrice) * 100; // PERCENT WHOLE DAY CHANGE
               let str = element;
               let splitPair = str.split("_");
               let marketInfopair = {
                  _id: element,
                  change24Hour: wholedayChange,
                  fromSymbol: splitPair[1],
                  high24Hour: currentMaxValue,
                  low24Hour: currentMinValue,
                  pairType: element,
                  percentChange: perWholedayChange,
                  price: lastTradePrice,
                  toSymbol: splitPair[0],
                  volume: 0.0,
                  volume24Hour: wholeDaytotalVolume,
                  pairSlash: splitPair[0] + "/" + splitPair[1],
               };
               res.code = responseCode.SUCCESS;
               res.msg = socketResponses._24HourMarketInfo;
               res.data = {
                  market: marketInfopair,
               };
               // EMITS THE DOCUMENT IN PUBLIC NAMESPACE AND MARKET INFO_PAIR_ROOM
               //console.log("EMIT market-info-pair")
               io.of(socketKeys.publicNSP).to(element + socketKeys._market_info_pair).emit(socketKeys.market_info_pair, res);
            });
         }
      } catch (error) {
         // IF SOMETHING GOES WRONG, THEN IT EMITS THE EMPTY ARRAY WITH APPROPRIATE RESPONSE MESSAGE
         res.code = responseCode.INTERNALSERVERERROR;
         res.msg = socketResponses.errorIn24HourMarketInfo;
         res.data = []
         //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS MARKET_INFO_PAIR CATCH BLOCK")
         //console.log("ERROR LOG  ====> ", error.message)
         io.of(socketKeys.publicNSP).to(element + socketKeys._market_info_pair).emit(socketKeys.market_info_pair, res);
      }

   });
};

////////////////MULTI PURPOSE FUNCTIONS/////////////////

async function walletUpdateByID(socketIO, user_id) {
   // THIS FUNCTION EMITS THE BALANCES OF EVERY WALLET THE USER HAS
   let io = socketIO;
   let res = {};
   try {
      // GETS THE WALLET FROM DATABASE
      const balance = await Wallet.find({
         user_id: ObjectId(user_id),
      })
      // CHECKS IF THE FETCHED WALLET ARRAY IS EMPTY OR NOT
         // IF WALLET ARRAY IS EMPTY, EMITS EMPTY ARRAY
         if (balance.length < 1) {
         res.data = [];
         res.msg = socketResponses.noWalletFound;
         res.status = responseCode.SUCCESS;
         //console.log("EMIT WalletBalance_+id length 0")
         io.to(user_id + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + user_id, res);
      }
         // IF WALLET ARRAY IS NOT EMPTY
         if (balance.length >= 1) {
         var obj = {};
         // DECLARED AN OBJECT AND CREATED KEY IN OBJECT AS THE CURRENCY SYMBOL AND VALUE AS THE CURRENCY BALANCE
         balance.forEach((data, i) => {
            obj[data.symbol] = data.balance;
         });
         res.data = obj;
         res.msg = socketResponses.foundWalletBalance + user_id; /////////
         res.status = responseCode.SUCCESS;
         //emit those results to the user
         //console.log("EMIT WalletBalance_+id")
         io.to(user_id + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + user_id, res);
      }
   } catch (error) {
      // IF ANYTHING GOES WRONG, EMITS THE EMPTY ARRAY WITH PRESCRIBED MESSAGE
      res.data = [];
      res.msg = socketResponses.internalServerError;
      res.status = responseCode.INTERNALSERVERERROR;
         // EMITTING EMPTY ARRAY WITH APPROPRIATE MESSAGE
         //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS WALLET_UPDATE_BY_ID CATCH BLOCK")
         //console.log("ERROR LOG  ====> ", error.message)
         io.to(user_id + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + user_id, res);
   }
}

async function redisTradeById(io, tradeDoc) {
   // THIS FUNCTION GETS THE LAST 10 TRADES OF CURRENT USER WHICH WERE MADE OF THE PROVIDED PAIR AND EMITS
   let makerTradeRes = {
      data: "",
      msg: "",
      status: ""
   };
   let takerTradeRes = {
      data: "",
      msg: "",
      status: ""
   };
   // let emitArray = []
   let makerArray = []
   let takerArray = []
   // let pairArr = []
   let latestTrade = []
   try { 
      // GETS ALL TRADES FROM REDIS
      let trades = await redisQueries.getDataCron("trades");
      trades.forEach(element => {
         // PARDE EVERY TRADE IN JSON AS REDIS STORES DATA IN STRINGS
         let strToObj = JSON.parse(element)
         // THIS FOR LOOP ADDS THE CURRENCY PAIRS IN PAIRARR ARRAY WITHOUT DUPLICATIONS
         // let checkPair = pairArr.includes(strToObj.currency_pair)
         // if (checkPair == false) {
         //    pairArr.push(strToObj.currency_pair)
         // }
         latestTrade.unshift(strToObj)
      })

      // pairArr.forEach(pair => {
         // FILTERS THE TRADES FOR CURRENT CURRENCY PAIR AND FOR CURRENT USER EITH ER AS MAKER OR TAKER
         latestTrade.forEach(element => {
            if (element.currency_pair == tradeDoc.currency_pair) {
               if (element.maker_id == tradeDoc.maker_id || element.taker_id == tradeDoc.maker_id) {
                  makerArray.push(element)
               }
               if (element.maker_id === tradeDoc.taker_id || element.taker_id === tradeDoc.taker_id) {
                  takerArray.push(element)
               }
               // emitArray.push(element)
            }
         })
         //again filtering the elements on the base of ids
         // emitArray.forEach(element => {
         //    if (element.maker_id == tradeDoc.maker_id || element.taker_id == tradeDoc.maker_id) {
         //       makerArray.push(element)
         //    }
         //    if (element.maker_id === tradeDoc.taker_id || element.taker_id === tradeDoc.taker_id) {
         //       takerArray.push(element)
         //    }
         // })
      // })
      //making object to emit
      makerTradeRes.data = makerArray.splice(0, 10);
      makerTradeRes.msg = socketResponses.foundRecentTradingCompletedOrdersOf + tradeDoc.maker_id;
      makerTradeRes.status = responseCode.SUCCESS;
      // EMITS THE RESULTS AS MAKER
      //console.log("EMIT id+tradeHistoryById as maker")
      io.to(tradeDoc.maker_id + socketKeys._tradeHistoryById).emit(tradeDoc.maker_id + socketKeys.tradeHistoryById, makerTradeRes);

      //making object to emit
      takerTradeRes.data = takerArray.splice(0, 10);
      takerTradeRes.msg = socketResponses.foundRecentTradingCompletedOrdersOf + tradeDoc.maker_id;
      takerTradeRes.status = responseCode.SUCCESS;
      // EMITS THE RESULTS AS TAKER
      //console.log("EMIT id+tradeHistoryById as taker")
      io.to(tradeDoc.taker_id + socketKeys._tradeHistoryById).emit(tradeDoc.taker_id + socketKeys.tradeHistoryById, takerTradeRes);
      

   } catch (error) {
      // IF ANYTHING GOES WRONG, THEN IT EMITS AN EMPTY ARRAY
      takerTradeRes.data = [];
      takerTradeRes.msg = error.message;
      takerTradeRes.status = responseCode.INTERNALSERVERERROR;
      // EMITS EMPTY ARRAY WITH APPROPRIATE MESSAGE
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS REDIS_TRADE_BY_ID CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(tradeDoc.taker_id + socketKeys._tradeHistoryById).emit(tradeDoc.taker_id + socketKeys.tradeHistoryById, takerTradeRes);
      io.to(tradeDoc.maker_id + socketKeys._tradeHistoryById).emit(tradeDoc.maker_id + socketKeys.tradeHistoryById, takerTradeRes);
   }
}

async function getOrderBook(socketIO, orderDoc) {
   // IF ORDER IS BUY, THIS FUNCTION GETS ALL THE BUY ORDERS AND EMITS THESE TO BUY_ORDER_BOOK_TRADING
   // IF ORDER IS SELL, THIS FUNCTION GETS ALL THE SELL ORDERS AND EMITS THESE TO SELL_ORDER_BOOK_TRADING
   let io = socketIO;
   let pair = orderDoc.pair;
   let res = {};
   try {
       // THIS FUNCTION RETURNS ALL ELEMENTS OF SORTED SET [ORDERS] IN REVERSE ORDER FROM REDIS WHICH MATCHED THE ORDER ACTION
      let getOrderBook = await redisQueries.getorderBook(orderDoc.action, orderDoc.pair);
      //CHECKS IF GIVEN ORDER ACTION IS BUY
      if (orderDoc.action == redisKeys.action_buy) {
         res.data = getOrderBook;
         res.msg = socketResponses.ordersBuyFetchedSuccessfully;
         res.status = responseCode.SUCCESS;
         // EMITS ALL THE BUY ORDERS TO BUY_ORDER_BOOK_TRADING
         //console.log("EMIT BuyOrderBookTrading")
         io.to(pair + socketKeys._BuyOrderBookTrading).emit(socketKeys.BuyOrderBookTrading, res);
      } else { //IF GIVEN ORDER ACTION IS SELL
         res.data = getOrderBook;
         res.msg = socketResponses.ordersSellFetchedSuccessfully;
         res.status = responseCode.SUCCESS;
         // EMITS ALL THE SELL ORDERS TO SELL_ORDER_BOOK_TRADING
         //console.log("EMIT SellOrderBookTrading")
         io.to(pair + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
      }
   } catch (error) {
      res.data = [];
      res.msg = socketResponses.errorinfetchingorderssell;
      res.status = responseCode.INTERNALSERVERERROR;
      //IF ANYTHING GOES WRONG, THEN IT EMITS THE EMPTY ARRAY WITH APPROPRIATE MESSAGE
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS GET_ORDER_BOOK CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(pair + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
   }

}

async function getOrderBookbyTrade(socketIO, tradeDoc) {
   // THIS FUNCTION GETS ALL THE BUY AND SELL ORDERS FROM REDIS AND EMITS
   let res = {};
   let io = socketIO;
   let pair = tradeDoc.currency_pair;
   try {
      // GETS THE BUY ORDERS FROM REDIS
      let getbuyOrderBook = await redisQueries.getorderBook(redisKeys.action_buy, pair);
      // GETS THE SELL ORDERS FROM REDIS
      let getsellOrderBook = await redisQueries.getorderBook(redisKeys.action_sell, pair);
      if (getbuyOrderBook) {
         // IF BUY ORDERS FOUND, THEN IT EMITS THOSE ORDERS
         res = {};
         res.data = getbuyOrderBook;
         res.msg = socketResponses.ordersBuyFetchedSuccessfully;
         res.status = responseCode.SUCCESS;
         // EMITS BUY ORDERS WITH APPROPRIATE MESSAGE
         //console.log("EMIT BuyOrderBookTrading")
         io.to(pair + socketKeys._BuyOrderBookTrading).emit(socketKeys.BuyOrderBookTrading, res);
      }
      else
         //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS GET_ORDER_BOOK_BY_TRADE: GET_BUY_ORDER_BOOK IS NULL")
      if (getsellOrderBook) {
         // IF SELL ORDERS FOUND, THEN IT EMITS THOSE ORDERS
         res = {};
         res.data = getsellOrderBook;
         res.msg = socketResponses.ordersSellFetchedSuccessfully;
         res.status = responseCode.SUCCESS;
         // EMITS SELL ORDERS WITH APPROPRIATE MESSAGE
         //console.log("EMIT SellOrderBookTrading")
         io.to(pair + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
      }
      else
         console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS GET_ORDER_BOOK_BY_TRADE: GET_SELL_ORDER_BOOK IS NULL")
   } catch (error) {
      // IF ANYTHING GOES WRONG, IT EMITS ERROR MESSAGE
      res.data = [];
      res.msg = error.message;
      res.status = responseCode.INTERNALSERVERERROR;
      // EMITS EMPTY ARRAY WITH APPROPRIATE MESSAGE
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS GET_ORDER_BOOK_BY_TRADE CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(pair + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
   }
   
}

async function openOrdersByID(socketIO, orderDoc) {
   // THIS FUNCTION EMITS THE OPEN AND PARTIALL FILLED ORDERS OF THE USER
   let io = socketIO;
   let pair = orderDoc.pair;
   let res = {};
   try {
      // THIS FUNCTION WAITS FOR 100 MILISECONDS TO MAKE SURE THAT ORDER DATA IS INSERTED IN THE REDIS FROM WHICH IT IS ABOUT TO EXTRACT THAT DATA
      //setTimeout(async function () {
         if (orderDoc) {
            // IF ORDER OBJECT IS RECEIVED, GET ITS USER_ID 
            let user_id = orderDoc.user_id;
            //GETS ALL THE OPEN AND PARTIAL FILLED ORDERS AGAINST THIS USER ID FROM REDIS
            let openOrder = await utilsFunc.getopenOrderbyID(pair, user_id);
            // IF OPEN OR PARTIALL FILLED ORDERS FOUND,
            if (openOrder.length > 0) {
               res.data = openOrder;
               res.msg = socketResponses.foundTradingOpenOrders;
               res.status = responseCode.SUCCESS;
               // EMITS THE FOUND ORDERS WITH APPROPRIATE MESASGE
               //console.log("EMIT id+findOpenOrdersById")
               io.to(user_id + socketKeys._findOpenOrdersById).emit(user_id + socketKeys.findOpenOrdersById, res);
            } else {
               // IF ORDERS ARE NOT FOUND,
               res.data = openOrder;
               res.msg = socketResponses.noOpenOrdersFound;
               res.status = responseCode.SUCCESS;
               //EMITS THE EMPTY ARRAY WITH APPROPRIATE MESASGE
               //console.log("EMIT id+findOpenOrdersById length 0")
               io.to(user_id + socketKeys._findOpenOrdersById).emit(user_id + socketKeys.findOpenOrdersById, res);
            }
         }
         else
         console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS OPEN_ORDERS_BY_ID: ORDER DOCUMENT IS INVALID")
      //}, 100);
   } catch (error) {
      // IN CASE SOMETHING GOES WRONG,
      res.data = [];
      res.msg = error.message;
      res.status = responseCode.INTERNALSERVERERROR;
      //IT EMITS EMPTY ARRAY WITH APPROPRIATE MESSAGE
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS OPEN_ORDERS_BY_ID CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(user_id + socketKeys._findOpenOrdersById).emit(user_id + socketKeys.findOpenOrdersById, res);
   }
}

async function openOrdersByIDTrades(socketIO, pair, user_id) {
   let io = socketIO;
   // THIS FUNCTION RETURNS THE OPEN OR PARTIAL FILLED ORDERS OF CURRENT USER FROM REDIS
   let res = {}
   try {
      // CHECKS IF USER ID OR PAIR IS PROVIDED
      if (pair || user_id) {
         // GETS ALL OPEN AND PARTIAL FILLED ORDERS OF CURRENT USER FROM REDIS
         let openOrder = await utilsFunc.getopenOrderbyID(pair, user_id);
         if (openOrder.length > 0) {
            res.data = openOrder;
            res.msg = socketResponses.foundTradingOpenOrders;
            res.status = responseCode.SUCCESS;
            // IF ORDERS FOUND, THEN EMITS THOSE ORDERS WITH APPROPRIATE MESSAGE
            //console.log("EMIT id+findOpenOrdersById")
            io.to(user_id + socketKeys._findOpenOrdersById).emit(user_id + socketKeys.findOpenOrdersById, res);
         } else {
            res.data = openOrder;
            res.msg = socketResponses.noOpenOrdersFound;
            res.status = responseCode.SUCCESS;
            // IF ORDERS NOT FOUND, THEN EMITS EMPTY ARRAY WITH APPROPRIATE MESSAGE
            //console.log("EMIT id+findOpenOrdersById length 0")
            io.to(user_id + socketKeys._findOpenOrdersById).emit(user_id + socketKeys.findOpenOrdersById, res);
         }
      }
      else
      console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS OPEN_ORDERS_BY_ID_TRADES: PAIR OR USER_ID NOT VALID")
   } catch (error) {
      // IF ANYTHING GOES WRONG
      res.data = [];
      res.msg = error.message;
      res.status = responseCode.INTERNALSERVERERROR;
      // EMITS EMPTY ARRAY WITH APPROPRIATE MESSAGE
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS OPEN_ORDERS_BY_ID_TRADES CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(user_id + socketKeys._findOpenOrdersById).emit(user_id + socketKeys.findOpenOrdersById, res);
   };
}

async function publicBuyOrderBook(socketIO, coin) {
   // THIS FUNCTION GETS ALL THE BUY ORDERS WHICH ARE EITHER OPEN OR PARTIALLY FILLED
   let io = socketIO;
   let res = {};
   try {
      if (coin) {
         // GETS BUY ORDERS FROM REDIS
         let buyOrders = await redisQueries.getorderBook(redisKeys.action_buy, coin);
         res.data = buyOrders;
         res.msg = socketResponses.ordersBuyFetchedSuccessfully;
         res.status = responseCode.SUCCESS;
         //EMITS THE BUY ORDERS
         //console.log("EMIT BuyOrderBookTrading")
         io.to(coin + socketKeys._BuyOrderBookTrading).emit(socketKeys.BuyOrderBookTrading, res);
      }
      else
         console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS PUBLIC_BUY_ORDER_BOOK: COIN NOT FOUND")
   } catch (error) {
      // IF ANYTHING GOES WRONG, THEN IT EMITS REQUIRED MESSAGE AND EMPTY ARRAY
      res.data = [];
      res.msg = socketResponses.errorHasOccuredInTradingOrderbook;
      res.status = responseCode.INTERNALSERVERERROR;
      // EMITS EMPTY ARRAY AND APPROPRIATE MESSAGE
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS PUBLIC_BUY_ORDER_BOOK CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(coin + socketKeys._BuyOrderBookTrading).emit(socketKeys.BuyOrderBookTrading, res);
   }

}

async function publicSellOrderBook(socketIO, coin) {
   // THIS FUNCTION GETS ALL THE SELL ORDERS WHICH ARE EITHER OPEN OR PARTIALLY FILLED
   let io = socketIO;
   let res = {};
   try {
      if (coin) {
         // GETS SELL ORDERS FROM REDIS
         let sellOrders = await redisQueries.getorderBook(redisKeys.action_sell, coin)
         res.data = sellOrders;
         res.msg = socketResponses.ordersSellFetchedSuccessfully;
         res.status = responseCode.SUCCESS;
         //EMITS THE SELL ORDERS
         //console.log("EMIT SellOrderBookTrading")
         io.to(coin + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
      }
      else
         console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS PUBLIC_SELL_ORDER_BOOK: COIN NOT FOUND")
   } catch (error) {
      // IF ANYTHING GOES WRONG, THEN IT EMITS REQUIRED MESSAGE AND EMPTY ARRAY
      res.data = [];
      res.msg = socketResponses.errorHasOccuredInTradingOrderbook;
      res.status = responseCode.INTERNALSERVERERROR;
      // EMITS EMPTY ARRAY AND APPROPRIATE MESSAGE
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS PUBLIC_SELL_ORDER_BOOK CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(coin + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
   }
}

async function getLatestTrade(io,tradeDoc) {
   // THIS FUNCTION GETS THE LAST 10 TRADES MADE OF THE PROVIDED PAIR AND EMITS
   let res = {}
   let pairArr = []
   let latestTrade = []
   try {
      // GET ALL THE TRADES FROM REDIS
      let trades = await redisQueries.getDataCron("trades");
      // PARSE EVERY TRADE DOCUMENT TO JSON OBJECT AS REDIS STORES DOCUMENTS AS STRINGS
      trades.forEach(element => {
         let strToObj = JSON.parse(element)
         // CHECKPAIR IS TRUE IF PAIRARR ARRAY HAS TRADE_CURRENCY_PAIR IN IT.
         // ON FIRST ITERATION, IT WOULD BE FALSE BY DEFAULT AS PAIRARR IS EMPTY ARARY AT FIRST ITERATION
         let checkPair = pairArr.includes(strToObj.currency_pair)
          if (checkPair == false) {
             pairArr.push(strToObj.currency_pair)
          }
          // BY THE END OF THIS FOR LOOP, PAIRARR ARRAY WILL HAVE ALL THE TRADE DOCUMENTS' PAIRS WITHOUT DUPLICATIONS
         latestTrade.unshift(strToObj) // EVERY TRADE IS INSERTED IN LATESTTRADE ARRAY
      })
      // THE FOLLOWING FOR LOOP FILTERS OUT TRADES WITH PROVIDED CURRENCY PAIR
       pairArr.forEach(pair => {
         let emitArray = []
         latestTrade.forEach(element => {
            if (element.currency_pair === tradeDoc.currency_pair) {
               emitArray.push(element)
            }
          })
      // TAKES OUT FIRST 10 ARRAYS WHICH ARE ORIGINALLY THE LAST 10 TRADES OF PROVIDED CURRENCY PAIR
      res.data = emitArray.splice(0, 10);
      res.msg = socketResponses.foundRecentTradingCompletedOrders;
      res.status = responseCode.SUCCESS;
      // EMITS THE ARRAY WITH APPROPRIATE MESSAGE
      //console.log("EMIT tradeHistory")
      io.to(pair + socketKeys._tradeHistory).emit(socketKeys.tradeHistory, res);
      })
      
      
   } catch (error) {
      // IF ANYTHING GOES WRONG
      res.data = [];
      res.msg = error.message;
      res.status = responseCode.INTERNALSERVERERROR;
      // EMITS THE EMPTY ARRAY
      //console.log("ERROR LOG  =====================================================>  ORDERS.SOCKET.JS GET_LATEST_TRADE CATCH BLOCK")
      //console.log("ERROR LOG  ====> ", error.message)
      io.to(pair + socketKeys._tradeHistory).emit(socketKeys.tradeHistory, res);
   }
}
