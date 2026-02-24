// IMPORT FILES
const responseEmit = require("../enums/ResponseEmitsEnum")
const key = require("../enums/keyWordsEnum")

let socket = io.connect('http://localhost:5000');
// let socket = io.connect('http://18.220.38.167:4000/');

let intervalSec = 3;
let coin = 'BITCOIN';
let pair = 'BTC/USDT'
let id = '5d24b21553ebfc00ec62b37c';
let userid = '5d9cd5ef4153bb546cb4d6c0';

let buy = 'BTC';
let sell = 'USDT';

// socket.emit(responseEmit.coin_Price, 'LTC/ETH');
// socket.on(responseEmit.coin_Price, (data) =>
// {
//     console.log(responseEmit.coin_Price," ",data);
// });

// socket.emit(responseEmit.recentTrades, 'BTCUSDT');
// socket.on(responseEmit.recentTrades, (data)=>
// {
//     console.log(responseEmit.recentTrades," ",data);
// });

// socket.on(responseEmit.buyOrderColonSave, (data) =>
//     console.log(responseEmit.buyOrderColonSave," ",data));

// socket.on(responseEmit.sellOrderColonSave, (data) =>
//     console.log(responseEmit.sellOrderColonSave," ",data));


// socket.on(responseEmit.buyOrderColonUpdate, (data) =>
//     console.log(responseEmit.buyOrderColonUpdate," ",data));

// socket.on(responseEmit.sellOrderColonUpdate, (data) =>
//     console.log(responseEmit.sellOrderColonUpdate," ",data));

// socket.on(responseEmit.tradeColonSave, (data) =>
//     console.log(responseEmit.tradeColonSave," ",data));

// socket.emit(responseEmit.tradeHistory, 'BTC_USDT');

// socket.on(responseEmit.tradeHistory, (data)=>
// {
//     console.log(responseEmit.tradeHistory," ",data);
// });

// socket.emit(responseEmit.sellOrderBookTrading, 'BTC_USDT');

//  socket.on(responseEmit.sellOrderBookTrading, (data) => {
//      console.log(responseEmit.sellOrderBookTrading," ",data);
//  });
socket.emit(responseEmit.landingMarket);

socket.on(responseEmit.landingMarket, (data) => {
  //  console.log(responseEmit.landingMarket," ",data);
});

 //socket.emit(responseEmit.buyBookOrderTrading, 'BTC_USDT');

// socket.on(responseEmit.buyBookOrderTrading, (data)=>
// {
//     console.log(responseEmit.buyBookOrderTrading," ",data);
// });





// socket.on(id+responseEmit._openOrder, (data) =>
// {
//     console.log(responseEmit._openOrder," ",data);
// });

// socket.emit(responseEmit.coinPrice, coin);
// socket.on(responseEmit.coinPrice, (data)=>
// {
//     console.log(responseEmit.coinPrice," ",data);
// });

// setInterval(()=>
// {
//     socket.emit(responseEmit.positionOrders, id);
// },intervalSec+'000');
// socket.on(id+responseEmit.positionOrders, (data)=>
// {
//     console.log(responseEmit.positionOrders," ",data);
// });

// socket.emit(responseEmit.findOpenOrdersById, userid);
// socket.on(userid + responseEmit.findOpenOrdersById, (data) => {
//     console.log(responseEmit.findOpenOrdersById," ",data);
// });

// socket.emit(responseEmit.sellWalletBalance, userid,sell);
// socket.on(userid + responseEmit.sellWalletBalance, (data) => {
//     console.log(responseEmit.sellWalletBalance," ",data);
// });

// socket.emit(responseEmit.buyWalletBalance,  userid,buy);
// socket.on(userid + responseEmit.buyWalletBalance, (data) => {
//     console.log(responseEmit.buyWalletBalance," ",data);
// });

// socket.emit(responseEmit.graphData, coin);
// socket.on(responseEmit.graphData, (data)=>
// {
//     console.log(responseEmit.graphData," ",data);
// });

// socket.emit(responseEmit.orderBookMargin, coin);
// socket.on(responseEmit.orderBookMargin, (data)=>
// {
//     console.log(responseEmit.orderBookMargin," ",data);
// });
