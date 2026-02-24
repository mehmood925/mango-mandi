// IMPORT FILES
const Trade = require("../model/trademodel");
const Orders = require("../model/ordermodel");
const Wallet = require("../model/walletmodel");
const User = require("../model/userModel")
const CoinMarketCap = require("node-coinmarketcap");
const MarketStats = require("../model/MarketStats");
const socketKeys = require("../enums/socketKeys");
const redisKeys = require("../enums/keyWordsEnum");
const socketResponses = require("../enums/socketResponses");
const supportedPairsModel = require("../model/supportedPairs");
const ResponseCodesEnum = require("../enums/ResponseCodesEnum");



// IMPORT LIBRARIES
const {
   ObjectId
} = require("mongodb");
const socketioAuth = require("socketio-auth");


// VARIABLES
let coinsData = [];

// FUNCTIONS
function onConnect(io, socket) {
   require("../controllers/tradingSockets/orders.socket").register(io);
}
module.exports = (io) => {
   onConnect(io);
   try {
      // CREATES NAMESPACES
      const public = io.of(socketKeys.publicNSP)
      const private = io.of(socketKeys.privateNSP)

      /////////////////PUBLIC NAMESPACE///////////////////
      public.on(socketKeys.connection, (socket) => {
         console.log("||||||||||||||||||||||||||||||||||||||||||SOCKET CONNECTED||||||||||||||||||||||||||||||||||||||||")
         console.log(socket.id)


         ////////////CONNECTION////////////
         socket.on(socketKeys.connection, () => {
            console.log(socket.id + " " + socketKeys.socketConnected)
         })


         ///////////////ROOM//////////////
         socket.on(socketKeys.room, async (pair) => {




            // JOINS PAIR_SELL_ORDER_BOOK_TRADING
            socket.join(pair + socketKeys._SellOrderBookTrading);
            let coin = pair;
            let res = {};
            try {
               if (coin) {
                  // GETS ALL ORDERS FROM DATABASE AND GROUPS THEM ON PRICES AND KEY IS SET AS FILLED AMOUNT AS THE SUM OF ALL FILLED AMOUNT IN THAT PRICE
                  const sellOrders = await Orders.aggregate(
                     [{
                           $match: {
                              $or: [{
                                    status: socketKeys.open,
                                 },
                                 {
                                    status: socketKeys.partial_filled,
                                 },
                              ],
                              pair: coin,
                              action: redisKeys.action_sell,
                           },
                        },
                        {
                           $group: {
                              _id: "$unit_price",
                              amount: {
                                 $sum: "$amount",
                              },
                              filled_amount: {
                                 $sum: "$filled_amount",
                              },
                           },
                        },
                        {
                           $project: {
                              _id: 0,
                              unit_price: "$_id",
                              amount: 1,
                              filled_amount: 1,
                              pair: coin,
                              action: redisKeys.action_sell,
                              buy_currency: coin.split("_")[0],
                              sell_currency: coin.split("_")[1],
                              type: "limit",
                           },
                        }, {
                           $sort: {
                              unit_price: -1
                           }
                        }
                     ])
                  // PREPARES THE RESPONSE DOCUMENT
                  res.data = sellOrders;
                  res.msg = socketResponses.ordersSellFetchedSuccessfully;
                  res.status = ResponseCodesEnum.SUCCESS;
                  //INITIAL EMIT results
                  console.log("INITIAL EMIT sellOrderBookTrading")
                  // public.in(pair + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
                  socket.emit(socketKeys.SellOrderBookTrading, res);
               } else
                  console.log("ERROR LOG  =====================================================>  SOCKETIO.JS SELL_ORDER_BOOK_TRADING COIN IS INVALID")
            } catch (error) {
               res.data = [];
               res.msg = error.message;
               res.status = ResponseCodesEnum.INTERNALSERVERERROR;
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS SELL_ORDER_BOOK_TRADING CATCH BLOCK")
               console.log("ERROR LOG  ====> ", error.message)
               // public.in(pair + socketKeys._SellOrderBookTrading).emit(socketKeys.SellOrderBookTrading, res);
               socket.emit(socketKeys.SellOrderBookTrading, res);
            }





            // JOINS PAIR_BUY_ORDER_BOOK_TRADING
            socket.join(pair + socketKeys._BuyOrderBookTrading);
            res = {};
            try {
               if (coin) {
                  // GETS ALL ORDERS FROM DATABASE AND GROUPS THEM ON PRICES AND KEY IS SET AS FILLED AMOUNT AS THE SUM OF ALL FILLED AMOUNT IN THAT PRICE
                  const buyOrders = await Orders.aggregate(
                     [{
                           $match: {
                              $or: [{
                                    status: socketKeys.open,
                                 },
                                 {
                                    status: socketKeys.partial_filled,
                                 },
                              ],
                              pair: coin,
                              action: redisKeys.action_buy,
                           },
                        },
                        {
                           $group: {
                              _id: "$unit_price",
                              amount: {
                                 $sum: "$amount",
                              },
                              filled_amount: {
                                 $sum: "$filled_amount",
                              },
                           },
                        },
                        {
                           $project: {
                              _id: 0,
                              unit_price: "$_id",
                              amount: 1,
                              filled_amount: 1,
                              pair: coin,
                              action: redisKeys.action_buy,
                              buy_currency: coin.split("_")[0],
                              sell_currency: coin.split("_")[1],
                              type: "limit",
                           },
                        },
                        {
                           $sort: {
                              unit_price: -1
                           }
                        }
                     ])
                  // PREPARING RESPONSE DOCUMENT
                  res.data = buyOrders;
                  res.msg = socketResponses.ordersBuyFetchedSuccessfully;
                  res.status = ResponseCodesEnum.SUCCESS;
                  //INITIAL EMIT results
                  console.log("INITIAL EMIT buyOrderBookTrading")
                  // public.in(pair + socketKeys._BuyOrderBookTrading).emit(socketKeys.BuyOrderBookTrading, res);
                  socket.emit(socketKeys.BuyOrderBookTrading, res);
               } else
                  console.log("ERROR LOG  =====================================================>  SOCKETIO.JS BUY_ORDER_BOOK_TRADING COIN IS INVALID")
            } catch (error) {
               res.data = [];
               res.msg = error.message;
               res.status = ResponseCodesEnum.INTERNALSERVERERROR;
               //INITIAL EMIT results
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS BUY_ORDER_BOOK_TRADING CATCH BLOCK")
               console.log("ERROR LOG  ====> ", error.message)
               // public.in(pair + socketKeys._BuyOrderBookTrading).emit(socketKeys.BuyOrderBookTrading, res);
               socket.emit(socketKeys.BuyOrderBookTrading, res);
            }





            // JOINS PAIR_TRADE_HISTORY
            socket.join(pair + socketKeys._tradeHistory);
            res = {};
            try {
               // GETS THE LAST 10 TRADES OF PRESCRIBED CURRENCY PAIR
               const trade = await Trade.find({
                     currency_pair: coin,
                  })
                  .sort({
                     created_at: socketKeys.desc,
                  })
                  .limit(10)
               // PREPARES THE RESPONSE DOCUMENT
               res.data = trade;
               res.msg = socketResponses.foundRecentTradingCompletedOrders;
               res.status = ResponseCodesEnum.SUCCESS;
               //INITIAL EMIT results
               console.log("INITIAL EMIT tradeHistory")
               // public.in(pair + socketKeys._tradeHistory).emit(socketKeys.tradeHistory, res);
               socket.emit(socketKeys.tradeHistory, res);
            } catch (error) {
               res.data = [];
               res.msg = error.message;
               res.status = ResponseCodesEnum.BADREQUEST;
               //INITIAL EMIT results
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PAIR+TRADE_HISTORY CATCH BLOCK")
               console.log("ERROR LOG  ====> ", error.message)
               // public.in(pair + socketKeys._tradeHistory).emit(socketKeys.tradeHistory, res);
               socket.emit(socketKeys.tradeHistory, res);
            }






            // JOINS PAIR_MARKET_INFO_PAIR
            res = {};
            socket.join(pair + socketKeys._market_info_pair);
            try {
               //GET WHOLEVOLUME OF COINS FROM MONGODB
               let wholeDayVolume = await Orders.aggregate([{
                     $match: {
                        pair: pair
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
               //GETTING MAX AND MIN OF THE COIN PRICE FROM TRADES COLLECTION
               let lastDay = new Date();
               lastDay.setDate(lastDay.getDate() - 1); //SETTING PREVIOUS DATE
               let currentMaxMin = await Trade.aggregate([{
                     $match: {
                        currency_pair: pair,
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
               let prevlastDay = new Date();
               prevlastDay.setDate(prevlastDay.getDate() - 2); //SETING PRIVIOUS LAST DATE
               //GETTING HIGH AND LOW PRICE OF COIN IN LAST 24 HOURS
               let prevlastMaxMin = await Trade.aggregate([{
                     $match: {
                        currency_pair: pair,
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
                        price: {
                           $first: "$price",
                        },
                     },
                  },
               ]);
               //GET LATEST PRICE OF A COIN
               let lastPrice = await Trade.aggregate([{
                     $match: {
                        currency_pair: pair,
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
               let currentMaxValue;
               let currentMinValue;
               let wholeDaytotalVolume;
               if (currentMaxMin.length == 0) {
                  currentMaxValue = 0;
                  currentMinValue = 0;
               } else {
                  currentMaxValue = currentMaxMin[0].high24Hour;
                  currentMinValue = currentMaxMin[0].low24Hour;
               }
               if (wholeDayVolume.length == 0) {
                  wholeDaytotalVolume = 0;
               } else {
                  wholeDaytotalVolume = wholeDayVolume[0].wholedayTotal;
               }

               let lastTradePrice;
               if (lastPrice.length == 0) {
                  lastTradePrice = 0;
               } else {
                  lastTradePrice = lastPrice[0].price;
               }
               let prevlastTradePrice;
               if (prevlastMaxMin.length == 0) {
                  prevlastTradePrice = 0;
               } else {
                  prevlastTradePrice = prevlastMaxMin[0].price;
               }
               // COMPILING THOSE RESULTS AND SORTING INT0 AN OBJECT.
               let wholedayChange = lastTradePrice - prevlastTradePrice;
               let perWholedayChange = (wholedayChange / lastTradePrice) * 100;
               let str = pair;
               let splitPair = str.split("_");
               let marketInfopair = {
                  _id: pair,
                  change24Hour: wholedayChange,
                  fromSymbol: splitPair[1],
                  high24Hour: currentMaxValue,
                  low24Hour: currentMinValue,
                  pairType: pair,
                  percentChange: perWholedayChange,
                  price: lastTradePrice,
                  toSymbol: splitPair[0],
                  volume: 0.0,
                  volume24Hour: wholeDaytotalVolume,
                  pairSlash: splitPair[0] + "/" + splitPair[1],
               };

               res.code = ResponseCodesEnum.SUCCESS;
               res.msg = socketResponses._24HourMarketInfo;
               res.data = {
                  market: marketInfopair,
               };
               //INITIAL EMIT results
               console.log("INITIAL EMIT market-info-pair")
               socket.emit(socketKeys.market_info_pair, res);
            } catch (error) {
               res.code = ResponseCodesEnum.INTERNALSERVERERROR;
               res.msg = error.message;
               res.data = []
               //INITIAL EMIT results
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS MARKET_INFO_PAIR CATCH BLOCK")
               console.log("ERROR LOG  ====> ", error.message)
               socket.emit(socketKeys.market_info_pair, res);
            }
         })

         //////////////////COIN-PRICE//////////////////
         socket.on(socketKeys.coin_price, async (coin) => {
            let res = {}
            //console.log("In coin price")
            try {
               var pair = coin.split("/");
               var from = pair[1];
               coin = coin.replace("/", "");
               //FINDING COINS FROM MARKET COLLECTION
               const coins = await MarketStats.find({
                  status: socketKeys.status_enabled,
                  symbol: from,
               })
               if (coins) {
                  res.data = coins
                  res.status = ResponseCodesEnum.SUCCESS
                  res.msg = socketResponses.foundCoins
                  //INITIAL EMIT results
                  console.log("INITIAL EMIT coin-price")
                  socket.emit(socketKeys.coin_price, res)
               }
            } catch (error) {
               res.data = []
               res.status = ResponseCodesEnum.INTERNALSERVERERROR
               res.msg = error.message
               //INITIAL EMIT results
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS COIN_PRICE CATCH BLOCK")
               console.log("ERROR LOG  ====> ", error.message)
               public.emit(socketKeys.coin_price, res)
            }
         });

         /////////////////MARKET-INFO/////////////////////
         socket.on(socketKeys.market_info, async function (masterCoin) {
            var res = {};
            try {
               socket.join(socketKeys.market_info_details);
               //console.log("Joined market info details")
               var date1 = new Date(); // CURRENT DATE
               var date2 = new Date(); // CURRENT DATE
               var regExpression = ""; // REGULAR EXPRESSION TO FIND CURRENCY PAIR ENDING WITH THE COIN PROVIDED
               // REGULAR EXPRESSION TO FIND CURRENCY PAIR ENDING WITH THE COIN PROVIDED
               if (!masterCoin) {
                  regExpression = "";
               } else { // IF MASTER COIN IS PROVIDED, SETS THE REGEX
                  regExpression = masterCoin + "$";
               }
               //SETTING DATES FOR PREVIOUS TWO DAYS
               date1.setDate(date1.getDate() - 1); // SETS THE PAST 24 HOURS MARK
               date2.setDate(date2.getDate() - 2); // SETS THE PAST 48 HOURS MARK

               //using facet for orders
               const orderFacet = await Orders.aggregate([{ // USES FACET FOR SGETTING MULTIPLE AGGREGATES FOR ORDER COLLECTION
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
                              volume24Hour: { // PAST 24 HOURS VOLUME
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
                                 $regex: regExpression
                              },
                              $and: [{
                                    created_at: {
                                       $gte: date2
                                    }
                                 },
                                 {
                                    created_at: {
                                       $lte: date1
                                    }
                                 }
                              ],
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
               let orderResults1 = orderFacet[0].orderResults1
               let orderResults = orderFacet[0].orderResults
               let tradeResults = tradeFacet[0].tradeResults
               let lastTradeResult = tradeFacet[0].lastTradeResults
               let newTradeResults = tradeFacet[0].newTradeResults

               let supportedPairs = await supportedPairsModel.find({
                  pair: {
                     $regex: regExpression
                  }
               })
               var info = [];
               let obj = {};
               if (orderResults1.length != 0) {

                  // THIS FOR LOOP GETS THE CURRENCY PAIR, PAIR TYPE AND ITS VOLUME IF IT IS IN SUPPORTED PAIR LIST
                  for (var j = 0; j < supportedPairs.length; j++) {
                     obj = {};
                     for (var i = 0; i < orderResults1.length; i++) { // CHECK FOR SUPPORTED PAIR SUPPORT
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
                     info.push(obj); // THE DATA GETS PUSHED IN INFO IN EITHER CASES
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
                        info[i].price = 0.0;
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
                     //GETTING BUY AND SELL CURRENCY, AFTER THAT MAKE SLASH(/) COIN PAIR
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
                  //IF NO ORDERS FOUND FROM MONGODB THEN ALL THESE FIELDS ARE SET AS EMPTY.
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
               res.code = ResponseCodesEnum.SUCCESS;
               res.msg = socketResponses._24HourMarketInfo;
               res.data = {
                  market: info,
               };
               //INITIAL EMIT RESULTS.
               console.log("INITIAL EMIT market info")
               socket.emit(socketKeys.market_info, res);
            } catch (error) {
               res.code = ResponseCodesEnum.INTERNALSERVERERROR;
               res.data = [];
               res.msg = error.message
               //INITIAL EMIT RESULTS
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS MARKET_INFO CATCH BLOCK")
               console.log("ERROR LOG  ====> ", error.message)
               socket.emit(socketKeys.market_info, res);
            }

         });

         ///////////////////PRIVATE-ROOMS///////////////////////
         socket.on(socketKeys.privateRooms, async (id, pair) => {
            let res = {};
            console.log("id: ", id)
            console.log("pair: ", pair)
            socket.join(id + socketKeys._findOpenOrdersById);
            //console.log("Joined find open orders by id")
            if (id) {
               //FIND OPEN ORDERS OF A SPECIFIC USER
               try {
                  let gotId = id;
                  //FIND USER'S OPEN OR PARTIAL FILLED ORDERS
                  const order = await Orders.find({
                        user_id: ObjectId(gotId),
                        pair: pair,
                        $or: [{
                              status: socketKeys.open,
                           },
                           {
                              status: socketKeys.partial_filled,
                           },
                        ],
                     })
                     .sort({
                        unit_price: socketKeys.desc,
                     })
                  if (order.length < 1) {
                     res.data = [];
                     res.msg = socketResponses.noOpenOrder;
                     res.status = ResponseCodesEnum.SUCCESS;
                     //INITIAL EMIT RESULTS
                     console.log("INITIAL EMIT id+findOpenOrdersById length 0")
                     socket.emit(id + socketKeys.findOpenOrdersById, res);
                  }
                  if (order.length >= 1) {
                     var order_new = [];
                     order.forEach((data, i) => {
                        var obj = {
                           time: data.created_at,
                           _id: data._id,
                           pair: data.pair,
                           type: data.type,
                           action: data.action,
                           price: data.unit_price,
                           filled: parseFloat(data.filled_amount),
                           amount: parseFloat(data.amount),
                           total: (parseFloat(data.amount) * parseFloat(data.unit_price)).toFixed(8),
                           status: data.status,
                        };
                        order_new.push(obj);
                     });
                     res.data = order_new;
                     res.msg = socketResponses.foundTradingOpenOrders;
                     res.status = ResponseCodesEnum.SUCCESS;
                     //INITIAL EMIT RESULTS
                     console.log("INITIAL EMIT id+findOpenOrdersById")
                     socket.emit(id + socketKeys.findOpenOrdersById, res);
                  }
               } catch (error) {
                  res.data = [];
                  res.msg = error.message;
                  res.status = ResponseCodesEnum.INTERNALSERVERERROR;
                  //INITIAL EMIT RESULTS
                  console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+FIND_OPEN_ORDERS_BY_ID CATCH BLOCK")
                  console.log("ERROR LOG  ====> ", error.message)
                  socket.emit(id + socketKeys.findOpenOrdersById, res);
               }
            } else {
               res.data = [];
               res.msg = socketResponses.youNeedToLogin;
               res.status = ResponseCodesEnum.INTERNALSERVERERROR;
               //INITIAL EMIT RESULTS
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+FIND_OPEN_ORDERS_BY_ID USER_ID NOT VALID")
               console.log("ERROR LOG  ====> ", error.message)
               socket.emit(id + socketKeys.findOpenOrdersById, res);
            }

            //////////////////PRIVATE TRADES////////////////////////////
            let coin = pair;
            socket.join(id + socketKeys._tradeHistoryById);
            let tradeRes = {};
            if (id) {
               try {
                  //FINDING TRADES OF USER FROM MONGODB
                  const trade = await Trade.find({
                        currency_pair: coin,
                        $or: [{
                              maker_id: id,
                           },
                           {
                              taker_id: id,
                           },
                        ],
                     })
                     .sort({
                        created_at: socketKeys.desc,
                     })
                     .limit(10)
                  tradeRes.data = trade;
                  tradeRes.msg = socketResponses.foundRecentTradingCompletedOrdersOf + id;
                  tradeRes.status = ResponseCodesEnum.SUCCESS;
                  //INITIAL EMIT RESULTS
                  console.log("INITIAL EMIT id+tradeHistoryById")
                  socket.emit(id + socketKeys.tradeHistoryById, tradeRes);
               } catch (error) {
                  tradeRes.data = [];
                  tradeRes.msg = error.message
                  tradeRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
                  //INITIAL EMIT RESULTS
                  console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+TRADE_HISTORY CATCH BLOCK")
                  console.log("ERROR LOG  ====> ", error.message)
                  socket.emit(id + socketKeys.tradeHistoryById, tradeRes);
               }

            } else {
               tradeRes.data = [];
               tradeRes.msg = socketResponses.youNeedToLogin;
               tradeRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
               //INITIAL EMIT RESULTS
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+TRADE_HISTORY INVALID USER_ID")
               console.log("ERROR LOG  ====> ", error.message)
               socket.emit(id + socketKeys.tradeHistoryById, tradeRes);
            }

            ///////////////////WALLET BALANCES////////////
            socket.join(id + socketKeys._WalletBalance);
            //console.log("Joined wallet balance")
            let walletBalRes = {};
            let gotId = id;
            if (id) {
               try {
                  //FIND WALLET OF USER
                  const balance = await Wallet.find({
                     user_id: ObjectId(gotId),
                  })
                  if (balance.length < 1) {
                     walletBalRes.data = [];
                     walletBalRes.msg = socketResponses.noWalletFound;
                     walletBalRes.status = ResponseCodesEnum.SUCCESS;
                     //INITIAL EMIT RESULTS
                     console.log("INITIAL EMIT WalletBalance_+id length 0")
                     public.in(gotId + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes);
                  }
                  if (balance.length >= 1) {
                     var obj = {};
                     balance.forEach((data, i) => {
                        obj[data.symbol] = data.balance;
                     });
                     walletBalRes.data = obj;
                     walletBalRes.msg = socketResponses.Foundwalletbalancefor + gotId;
                     walletBalRes.status = ResponseCodesEnum.SUCCESS;
                     //INITIAL EMIT RESULTS
                     console.log("INITIAL EMIT WalletBalance_+id")
                     public.in(id + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes);
                  }
               } catch (error) {
                  walletBalRes.data = [];
                  walletBalRes.msg = error.message;
                  walletBalRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
                  //INITIAL EMIT RESULTS
                  console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+WALLET_BALANCE CATCH BLOCK")
                  console.log("ERROR LOG  ====> ", error.message)
                  public.in(gotId + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes)
               }
            } else {
               walletBalRes.data = [];
               walletBalRes.msg = socketResponses.youNeedToLogin;
               walletBalRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
               //INITIAL EMIT RESULTS
               console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+WALLET_BALANCE INVALID USER_ID")
               console.log("ERROR LOG  ====> ", error.message)
               public.in(gotId + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes);
            }
         });
         ///////////////DISCONNECTION///////////////////
         socket.on(socketKeys.disconnect, () => {
            //console.log(socket.id +" "+ socketKeys.ISDISCONNECTED)
         })

      })
      //////////////////PRIVATE NSP////////////
      private.on(socketKeys.connection, (socket) => {
         // commenting this code for purpose
         // IN THIS USED SOCKET-IO AUTH LIBRARY 
         // IT REQUIRES 4 PARAMETS THAT IS AUTHENTICATE, POST-AUTHENTICATE, TIMEOUT, DISCONNECT
         //AUTHENTICATE FUNCTION IS INTIALIZING
         // const authenticate = async (socket, data, callback) => {

         //    try {
         //       // STORING DATA IN A OBJECT 
         //       const { email, password } = data;
         //       //CHECK IF EMPTY FIELDS
         //       if(email===""||password===""||email===undefined||password===undefined){
         //          //EMITING UNAUTHORIZED WITH MESSAGE OF INVALID INPUTS
         //          socket.emit(socketKeys.unauthorized, socketKeys.invalid_inputs)
         //       }else{
         //          //FINDING IF USER EXISTS IN MONGODB OR NOT   
         //          const user = await User.findOne({ Email:email });
         //          if(!user){
         //             //IF NOT USER EMITING RESULTS
         //             socket.emit(socketKeys.unauthorized, socketKeys.userNotFound)
         //          }else{
         //             //VERIFYING PASSWORD
         //             user.verifyPassword(user.Password,password)
         //                .then((result)=>{
         //                   if(result===false){
         //                      socket.emit(socketKeys.unauthorized, socketKeys.incorrectpassword)
         //                   }else{
         //                      socket.emit(socketKeys.authorized, {"User":user})
         //                      callback(null, user)
         //                   }
         //                })
         //                .catch(err=>{
         //                   //console.log(socketKeys.verifypasswordcatch,err.message);
         //                })
         //          }
         //       }
         //    } catch (error) {
         //       //IF ANYTHING FAILD THE CALLBACK FUNCTION IS CALLED AND ERROR IS ARISES
         //       //console.log("catch error",error);
         //      callback(null,error);
         //    }
         //  };
         //  // Register Actions
         //  //AFTER AUTHENTICATION THE FUNCTION IS DEFINED WHAT WILL HAPPEN NEXT
         //  const postAuthenticate = (socket,data) => {
         ///////////////////PRIVATE-ROOMS///////////////////////
         // socket.on(socketKeys.privateRooms, async (id, pair) => {
         //    let res = {};
         //    console.log("id: ", id)
         //    console.log("pair: ", pair)
         //    socket.join(id + socketKeys._findOpenOrdersById);
         //    //console.log("Joined find open orders by id")
         //    if (id) {
         //       //FIND OPEN ORDERS OF A SPECIFIC USER
         //       try {
         //          let gotId = id;
         //          //FIND USER'S OPEN OR PARTIAL FILLED ORDERS
         //          const order = await Orders.find({
         //                user_id: ObjectId(gotId),
         //                pair: pair,
         //                $or: [{
         //                      status: socketKeys.open,
         //                   },
         //                   {
         //                      status: socketKeys.partial_filled,
         //                   },
         //                ],
         //             })
         //             .sort({
         //                unit_price: socketKeys.desc,
         //             })
         //          if (order.length < 1) {
         //             res.data = [];
         //             res.msg = socketResponses.noOpenOrder;
         //             res.status = ResponseCodesEnum.SUCCESS;
         //             //INITIAL EMIT RESULTS
         //             console.log("INITIAL EMIT id+findOpenOrdersById length 0")
         //             socket.emit(id + socketKeys.findOpenOrdersById, res);
         //          }
         //          if (order.length >= 1) {
         //             var order_new = [];
         //             order.forEach((data, i) => {
         //                var obj = {
         //                   time: data.created_at,
         //                   _id: data._id,
         //                   pair: data.pair,
         //                   type: data.type,
         //                   action: data.action,
         //                   price: data.unit_price,
         //                   filled: parseFloat(data.filled_amount),
         //                   amount: parseFloat(data.amount),
         //                   total: (parseFloat(data.amount) * parseFloat(data.unit_price)).toFixed(8),
         //                   status: data.status,
         //                };
         //                order_new.push(obj);
         //             });
         //             res.data = order_new;
         //             res.msg = socketResponses.foundTradingOpenOrders;
         //             res.status = ResponseCodesEnum.SUCCESS;
         //             //INITIAL EMIT RESULTS
         //             console.log("INITIAL EMIT id+findOpenOrdersById")
         //             socket.emit(id + socketKeys.findOpenOrdersById, res);
         //          }
         //       } catch (error) {
         //          res.data = [];
         //          res.msg = error.message;
         //          res.status = ResponseCodesEnum.INTERNALSERVERERROR;
         //          //INITIAL EMIT RESULTS
         //          console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+FIND_OPEN_ORDERS_BY_ID CATCH BLOCK")
         //          console.log("ERROR LOG  ====> ", error.message)
         //          socket.emit(id + socketKeys.findOpenOrdersById, res);
         //       }
         //    } else {
         //       res.data = [];
         //       res.msg = socketResponses.youNeedToLogin;
         //       res.status = ResponseCodesEnum.INTERNALSERVERERROR;
         //       //INITIAL EMIT RESULTS
         //       console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+FIND_OPEN_ORDERS_BY_ID USER_ID NOT VALID")
         //       console.log("ERROR LOG  ====> ", error.message)
         //       socket.emit(id + socketKeys.findOpenOrdersById, res);
         //    }

         //    //////////////////PRIVATE TRADES////////////////////////////
         //    let coin = pair;
         //    socket.join(id + socketKeys._tradeHistoryById);
         //    let tradeRes = {};
         //    if (id) {
         //       try {
         //          //FINDING TRADES OF USER FROM MONGODB
         //          const trade = await Trade.find({
         //                currency_pair: coin,
         //                $or: [{
         //                      maker_id: id,
         //                   },
         //                   {
         //                      taker_id: id,
         //                   },
         //                ],
         //             })
         //             .sort({
         //                created_at: socketKeys.desc,
         //             })
         //             .limit(10)
         //          tradeRes.data = trade;
         //          tradeRes.msg = socketResponses.foundRecentTradingCompletedOrdersOf + id;
         //          tradeRes.status = ResponseCodesEnum.SUCCESS;
         //          //INITIAL EMIT RESULTS
         //          console.log("INITIAL EMIT id+tradeHistoryById")
         //          socket.emit(id + socketKeys.tradeHistoryById, tradeRes);
         //       } catch (error) {
         //          tradeRes.data = [];
         //          tradeRes.msg = error.message
         //          tradeRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
         //          //INITIAL EMIT RESULTS
         //          console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+TRADE_HISTORY CATCH BLOCK")
         //          console.log("ERROR LOG  ====> ", error.message)
         //          socket.emit(id + socketKeys.tradeHistoryById, tradeRes);
         //       }

         //    } else {
         //       tradeRes.data = [];
         //       tradeRes.msg = socketResponses.youNeedToLogin;
         //       tradeRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
         //       //INITIAL EMIT RESULTS
         //       console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+TRADE_HISTORY INVALID USER_ID")
         //       console.log("ERROR LOG  ====> ", error.message)
         //       socket.emit(id + socketKeys.tradeHistoryById, tradeRes);
         //    }

         //    ///////////////////WALLET BALANCES////////////
         //    socket.join(id + socketKeys._WalletBalance);
         //    //console.log("Joined wallet balance")
         //    let walletBalRes = {};
         //    let gotId = id;
         //    if (id) {
         //       try {
         //          //FIND WALLET OF USER
         //          const balance = await Wallet.find({
         //             user_id: ObjectId(gotId),
         //          })
         //          if (balance.length < 1) {
         //             walletBalRes.data = [];
         //             walletBalRes.msg = socketResponses.noWalletFound;
         //             walletBalRes.status = ResponseCodesEnum.SUCCESS;
         //             //INITIAL EMIT RESULTS
         //             console.log("INITIAL EMIT WalletBalance_+id length 0")
         //             public.in(gotId + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes);
         //          }
         //          if (balance.length >= 1) {
         //             var obj = {};
         //             balance.forEach((data, i) => {
         //                obj[data.symbol] = data.balance;
         //             });
         //             walletBalRes.data = obj;
         //             walletBalRes.msg = socketResponses.Foundwalletbalancefor + gotId;
         //             walletBalRes.status = ResponseCodesEnum.SUCCESS;
         //             //INITIAL EMIT RESULTS
         //             console.log("INITIAL EMIT WalletBalance_+id")
         //             public.in(id + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes);
         //          }
         //       } catch (error) {
         //          walletBalRes.data = [];
         //          walletBalRes.msg = error.message;
         //          walletBalRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
         //          //INITIAL EMIT RESULTS
         //          console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+WALLET_BALANCE CATCH BLOCK")
         //          console.log("ERROR LOG  ====> ", error.message)
         //          public.in(gotId + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes)
         //       }
         //    } else {
         //       walletBalRes.data = [];
         //       walletBalRes.msg = socketResponses.youNeedToLogin;
         //       walletBalRes.status = ResponseCodesEnum.INTERNALSERVERERROR;
         //       //INITIAL EMIT RESULTS
         //       console.log("ERROR LOG  =====================================================>  SOCKETIO.JS PRIVATE_ROOMS ID+WALLET_BALANCE INVALID USER_ID")
         //       console.log("ERROR LOG  ====> ", error.message)
         //       public.in(gotId + socketKeys._WalletBalance).emit(socketKeys.WalletBalance_ + gotId, walletBalRes);
         //    }
         // });
         //  };

         // Configure Authentication
         // IT REQUIRES SOCKET SERVER (private) AND IN THIS 2 FUNCTION IS USED
         // AUTHENTICATE, POSTAUTHENTICATE
         // socketioAuth(private, {
         //    authenticate,
         //    postAuthenticate,
         //    timeout: socketKeys.none
         // });
      })

   } catch (error) {
      //console.log(socketKeys.socketConnectionError, error.message);
   }
};
