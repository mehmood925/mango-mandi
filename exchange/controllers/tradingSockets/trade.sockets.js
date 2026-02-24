//USELESS
// "use strict";
// // IMPORT FILES
// const {
//    ObjectId
// } = require("mongodb");
// const Trade = require("../../model/trademodel");
// const Orders = require("../../model/ordermodel");
// const Wallet = require("../../model/walletmodel");
// const socketKeys = require("../../enums/socketKeys");
// const socketResponses = require("../../enums/socketResponses");
// const supportedPairsModel = require("../../model/supportedPairs");
// const ResponseCodesEnum = require("../../enums/ResponseCodesEnum");


// // FUNCTION
// exports.register = function (socket) {
//    socket = socket.of(socketKeys.publicNSP)
//    //console.log("socket: ",socket);
//    process.on(socketKeys.balance_update, async (savedBalance) => {
//       let res = {};
//       try {
//          var gotId = savedBalance.user_id;
//          const balance = await Wallet.find({
//             user_id: ObjectId(gotId),
//          })
//          if (balance.length < 1) {
//             res.data = [];
//             res.msg = socketResponses.noWalletFound;
//             res.status = ResponseCodesEnum.SUCCESS;
//             socket.emit(gotId + socketKeys.WalletBalance, res);
//          }
//          if (balance.length >= 1) {
//             var obj = {};
//             balance.forEach((data, i) => {
//                obj[data.symbol] = data.balance;
//             });
//             res.data = obj;
//             res.msg = socketResponses.foundWalletBalance;
//             res.status = ResponseCodesEnum.SUCCESS;
//             socket.emit(gotId + socketKeys.WalletBalance, res);
//          }
//       } catch (error) {
//          res.data = [];
//          res.msg = socketResponses.internalServerError;
//          res.status = ResponseCodesEnum.BADREQUEST;
//          socket.emit(gotId + socketKeys.WalletBalance, res);
//       }

//    });

//    process.on(socketKeys.trade_save, async (savedTrade) => {
//       //console.log("In trade_save: ",savedTrade)
//       let coin = savedTrade.currency_pair;
//       let res = {};
//       try {
//          const trade = await Trade.find({})
//             .sort({
//                created_at: socketKeys.desc,
//             })
//             .limit(10)
//          res.data = trade;
//          res.msg = socketResponses.foundRecentTradingCompletedOrders;
//          res.status = ResponseCodesEnum.SUCCESS;
//          socket.emit(socketKeys.tradeHistory, res);
//       } catch (error) {
//          res.data = [];
//          res.msg = socketResponses.Errorhasoccuredintradehistory;
//          res.status = ResponseCodesEnum.BADREQUEST;
//          socket.emit(socketKeys.tradeHistory, res);
//       }
//       ///////////////maker socket through history///////////////
//       let id = savedTrade.maker_id;
//       try {
//          const trade = await Trade.find({
//                currency_pair: coin,
//                maker_id: id,
//             })
//             .sort({
//                created_at: socketKeys.desc,
//             })
//             .limit(10)
//          res.data = trade;
//          res.msg = socketResponses.foundRecentTradingCompletedOrdersOf + id;
//          res.status = ResponseCodesEnum.SUCCESS;
//          // socket.emit(id + socketKeys.tradeHistoryById, res);
//       } catch (error) {
//          res.data = [];
//          res.msg = socketResponses.errorHasOccured;
//          res.status = ResponseCodesEnum.BADREQUEST;
//          socket.emit(id + socketKeys.tradeHistoryById, res)
//       }
//       /////////////////////taker trade history //////////////////////
//       id = savedTrade.taker_id;
//       try {
//          const trade = await Trade.find({
//                currency_pair: coin,
//                taker_id: id
//             })
//             .sort({
//                created_at: socketKeys.desc,
//             })
//             .limit(10)
//          res.data = trade;
//          res.msg = socketResponses.foundRecentTradingCompletedOrdersOf + id;
//          res.status = ResponseCodesEnum.SUCCESS;
//          socket.emit(id + socketKeys.tradeHistoryById, res);
//       } catch (error) {
//          res.data = [];
//          res.msg = socketResponses.errorHasOccured;
//          res.status = ResponseCodesEnum.BADREQUEST;
//          socket.emit(id + socketKeys.tradeHistoryById, res);
//       }
//       /////////////////////market info//////////
//       var masterCoin = "";
//       res = {};
//       var date1 = new Date();
//       var date2 = new Date();
//       var regExpression = "";
//       if (!masterCoin) {
//          regExpression = "";
//       } else {
//          regExpression = masterCoin + "$";
//       }
//       date1.setDate(date1.getDate() - 1);
//       date2.setDate(date2.getDate() - 2);
//       try {
//          const orderFacet = await Orders.aggregate([{
//             $facet: {
//                "orderResults": [{
//                      $match: {
//                         pair: {
//                            $regex: regExpression,
//                         },
//                         created_at: {
//                            $gte: date1,
//                         },
//                         $or: [{
//                               status: socketKeys.open,
//                            },
//                            {
//                               status: socketKeys.partial_filled,
//                            },
//                            {
//                               status: socketKeys.complete,
//                            },
//                         ],
//                      },
//                   },
//                   {
//                      $group: {
//                         _id: "$pair",
//                         volume24Hour: {
//                            $sum: "$amount",
//                         },
//                      },
//                   }
//                ],
//                "orderResults1": [{
//                      $match: {
//                         pair: {
//                            $regex: regExpression,
//                         },
//                         $or: [{
//                               status: socketKeys.open,
//                            },
//                            {
//                               status: socketKeys.partial_filled,
//                            },
//                            {
//                               status: socketKeys.complete,
//                            },
//                         ],
//                      },
//                   },
//                   {
//                      $group: {
//                         _id: "$pair",
//                         volume: {
//                            $sum: "$amount",
//                         },
//                      },
//                   },
//                ]
//             }
//          }])
//          const tradeFacet = await Trade.aggregate([{
//             $facet: {
//                "tradeResults": [{
//                      $match: {
//                         currency_pair: {
//                            $regex: regExpression,
//                         },
//                         created_at: {
//                            $gte: date1,
//                         },
//                      },
//                   },
//                   {
//                      $sort: {
//                         _id: -1,
//                      },
//                   },
//                   {
//                      $group: {
//                         _id: "$currency_pair",
//                         high24Hour: {
//                            $max: "$price",
//                         },
//                         low24Hour: {
//                            $min: "$price",
//                         },
//                         price: {
//                            $first: "$price",
//                         },
//                      },
//                   },
//                ],
//                "lastTradeResult": [{
//                      $match: {
//                         currency_pair: {
//                            $regex: regExpression,
//                         },
//                         $and: [{
//                               created_at: {
//                                  $gte: date2,
//                               },
//                            },
//                            {
//                               created_at: {
//                                  $lte: date1,
//                               },
//                            },
//                         ],
//                      },
//                   },
//                   {
//                      $sort: {
//                         _id: -1,
//                      },
//                   },
//                   {
//                      $group: {
//                         _id: "$currency_pair",
//                         high24Hour: {
//                            $max: "$price",
//                         },
//                         low24Hour: {
//                            $min: "$price",
//                         },
//                         price: {
//                            $first: "$price",
//                         },
//                      },
//                   },
//                ],
//                "newTradeResults": [{
//                      $match: {
//                         currency_pair: {
//                            $regex: regExpression,
//                         },
//                      },
//                   },
//                   {
//                      $sort: {
//                         _id: -1,
//                      },
//                   },
//                   {
//                      $group: {
//                         _id: "$currency_pair",
//                         price: {
//                            $first: "$price",
//                         },
//                      },
//                   },
//                ]
//             }
//          }])
//          let supportedPairs = await supportedPairsModel.find({
//             pair: {
//                $regex: regExpression,
//             },
//          })
//          let orderResults1 = orderFacet[0].orderResults1
//          let orderResults = orderFacet[0].orderResults
//          let tradeResults = tradeFacet[0].tradeResults
//          let lastTradeResult = tradeFacet[0].lastTradeResults
//          let newTradeResults = tradeFacet[0].newTradeResults

//          var marketInfo = [];
//          var info = [];
//          let obj = {};
//          if (orderResults1.length != 0) {
//             for (var j = 0; j < supportedPairs.length; j++) {
//                obj = {};
//                for (var i = 0; i < orderResults1.length; i++) {
//                   if (supportedPairs[j].pair == orderResults1[i]._id) {
//                      obj._id = supportedPairs[j].pair;
//                      obj.pairType = supportedPairs[j].pair;
//                      obj.volume = orderResults1[i].volume;
//                      i = orderResults1.length + 2;
//                   }
//                   if (i < orderResults1.length) {
//                      obj._id = supportedPairs[j].pair;
//                      obj.pairType = supportedPairs[j].pair;
//                      obj.volume = 0.0;
//                   }
//                }
//                info.push(obj);
//             }
//             if (orderResults.length != 0) {
//                for (var i = 0; i < info.length; i++) {
//                   for (var j = 0; j < orderResults.length; j++) {
//                      if (info[i].pair == orderResults[j]._id) {
//                         info[i].volume24Hour = orderResults[j].volume24Hour;
//                         j = orderResults.length + 2;
//                      }
//                      if (j < orderResults.length) {
//                         info[i].volume24Hour = 0.0;
//                      }
//                   }
//                }
//             } else {
//                for (var i = 0; i < info.length; i++) {
//                   info[i].volume24Hour = 0.0;
//                }
//             }

//             if (newTradeResults.length != 0) {
//                for (var i = 0; i < info.length; i++) {
//                   for (var j = 0; j < newTradeResults.length; j++) {
//                      if (info[i].pairType == newTradeResults[j]._id) {
//                         info[i].price = newTradeResults[j].price;
//                         j = newTradeResults.length + 1;
//                      }
//                      if (j < newTradeResults.length) {
//                         info[i].price = 0.0;
//                      }
//                   }
//                }
//             } else {
//                for (var i = 0; i < info.length; i++) {
//                   info[i].price = 0.0;
//                }
//             }

//             if (tradeResults.length != 0) {
//                for (var i = 0; i < info.length; i++) {
//                   for (var j = 0; j < tradeResults.length; j++) {
//                      if (info[i].pairType == tradeResults[j]._id) {
//                         info[i].high24Hour = tradeResults[j].high24Hour;
//                         info[i].low24Hour = tradeResults[j].low24Hour;
//                         j = tradeResults.length + 2;
//                      }
//                      if (j < tradeResults.length) {
//                         info[i].high24Hour = 0.0;
//                         info[i].low24Hour = 0.0;
//                      }
//                   }
//                }
//             } else {
//                for (var i = 0; i < info.length; i++) {
//                   info[i].high24Hour = 0.0;
//                   info[i].low24Hour = 0.0;
//                }
//             }

//             for (var i = 0; i < info.length; i++) {
//                let re = new RegExp("_|/");
//                let ch = info[i].pairType.split(re);
//                info[i].fromSymbol = ch[1];
//                info[i].toSymbol = ch[0];
//                info[i].pairSlash = ch[0] + "/" + ch[1];
//             }

//             var prices = [];
//             supportedPairs.forEach(function (pair) {
//                if (tradeResults.length != 0) {
//                   obj = {};
//                   for (var i = 0; i < tradeResults.length; i++) {
//                      if (pair.pair == tradeResults[i]._id) {
//                         obj.pairType = pair.pair;
//                         obj.currentPrice = tradeResults[i].price;
//                         i = tradeResults.length + 2;
//                      }
//                      if (i < tradeResults.length) {
//                         obj.pairType = pair.pair;
//                         obj.currentPrice = 0.0;
//                      }
//                   }
//                   prices.push(obj);
//                } else {
//                   obj = {};
//                   obj.pairType = pair.pair;
//                   obj.currentPrice = 0.0;
//                   prices.push(obj);
//                }
//             });

//             for (var j = 0; j < prices.length; j++) {
//                if (lastTradeResult.length != 0) {
//                   for (var i = 0; i < lastTradeResult.length; i++) {
//                      if (prices[j].pairType == lastTradeResult[i]._id) {
//                         prices[j].lastPrice = lastTradeResult[i].price;
//                         i = lastTradeResult.length + 2;
//                      }
//                      if (i < lastTradeResult.length) {
//                         prices[j].lastPrice = 0;
//                      }
//                   }
//                } else {
//                   prices[j].lastPrice = 0;
//                }
//             }

//             for (var i = 0; i < info.length; i++) {
//                for (var j = 0; j < prices.length; j++) {
//                   if (info[i]._id == prices[j].pairType) {
//                      info[i].change24Hour = prices[j].currentPrice - prices[j].lastPrice;
//                      info[i].percentChange = (info[i].change24Hour / prices[j].currentPrice) * 100;
//                      if (!info[i].percentChange) {
//                         info[i].percentChange = 0;
//                      }

//                      j = prices.length + 2;
//                   }

//                   if (j < prices.length) {
//                      info[i].change24Hour = 0;
//                      info[i].percentChange = 0;
//                   }
//                }
//             }
//          } else {
//             for (var i = 0; i < supportedPairs.length; i++) {
//                let re = new RegExp("_|/");
//                let ch = supportedPairs[i].pair.split(re);
//                info.push({
//                   _id: supportedPairs[i].pair,
//                   change24Hour: 0.0,
//                   fromSymbol: ch[1],
//                   high24Hour: 0.0,
//                   low24Hour: 0.0,
//                   pairType: supportedPairs[i].pair,
//                   percentChange: 0.0,
//                   price: 0.0,
//                   toSymbol: ch[0],
//                   volume: 0.0,
//                   volume24Hour: 0.0,
//                   pairSlash: ch[0] + "/" + ch[1],
//                });
//             }
//          }
//          res.code = 200;
//          res.msg = socketResponses._24HourMarketInfo;
//          res.data = {
//             market: info,
//          };
//          socket.emit(socketKeys.market_info, res);

//       } catch (error) {
//          ////console.log("Error in orderResults this", error);
//          res.code = 400;
//          res.tardes = [];
//          socket.emit(socketKeys.market_info, res);
//       };

//       /////////////////////////////////maker id////////////////////////////////////////////////
//       try {
//          gotId = savedTrade.maker_id;
//          const balance = await Wallet.find({
//             user_id: ObjectId(savedTrade.maker_id),
//          })
//          if (balance.length < 1) {
//             res.data = [];
//             res.msg = socketResponses.noWalletFound;
//             res.status = ResponseCodesEnum.SUCCESS;
//             socket.emit(gotId + socketKeys.WalletBalance, res);
//          }
//          if (balance.length >= 1) {
//             var obj = {};
//             balance.forEach((data, i) => {
//                obj[data.symbol] = data.balance;
//             });
//             res.data = obj;
//             res.msg = socketResponses.foundWalletBalance;
//             res.status = ResponseCodesEnum.SUCCESS;
//             socket.emit(gotId + socketKeys.WalletBalance, res);
//          }
//       } catch (error) {
//          res.data = [];
//          res.msg = socketResponses.internalServerError;
//          res.status = ResponseCodesEnum.BADREQUEST;
//          socket.emit(gotId + socketKeys.WalletBalance, res);
//       }
//       //////////////////////////taker id/////////////////////
//       try {
//          gotId = savedTrade.taker_id;
//          const balance = await Wallet.find({
//             user_id: ObjectId(savedTrade.taker_id),
//          })
//          if (balance.length < 1) {
//             res.data = [];
//             res.msg = socketResponses.noWalletFound;
//             res.status = ResponseCodesEnum.SUCCESS;
//             socket.emit(gotId + socketKeys.WalletBalance, res);
//          }
//          if (balance.length >= 1) {
//             let obj = {};
//             balance.forEach((data, i) => {
//                obj[data.symbol] = data.balance;
//             });
//             res.data = obj;
//             res.msg = socketResponses.foundWalletBalance;
//             res.status = ResponseCodesEnum.SUCCESS;
//             socket.emit(gotId + socketKeys.WalletBalance, res);
//          }
//       } catch (error) {
//          res.data = [];
//          res.msg = socketResponses.internalServerError;
//          res.status = ResponseCodesEnum.BADREQUEST;
//          socket.emit(gotId + socketKeys.WalletBalance, res);
//       }

//    });
// };
