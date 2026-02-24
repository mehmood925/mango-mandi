// var socket = io.connect("http://localhost:5000");

// console.log("trade history");
// socket.emit("tradeHistory", "ETH_BTC");
// socket.on("tradeHistory", function (data) {
//    console.log("tradeHistory", data);
// });
// let userid = "5e2a74b81eb99063241469fd";
// let socket = io.connect('http://18.220.38.167:4000/');

/* let intervalSec = 3;
let coin = "BITCOIN";
let pair = "BTC/USDT";
let id = "5d24b21553ebfc00ec62b37c";
let userid = "5d24b21553ebfc00ec62b37c";

let buy = "BTC";
let sell = "USDT"; */

/* socket.emit("test", "connection");
socket.on("test", data => {
   console.log("in testing data", data);
}); */
/* socket.emit("coin-price", "LTC/ETH");
socket.on("coin-price", data => {
   console.log("Coin Price", data);
});
 */
// socket.emit('recentTrades', 'BTCUSDT');

// socket.on('recentTrades', (data)=>
// {
//     console.log('Recent Trades ',data);
// });

// socket.on('buyOrder:save', (data) =>
//     console.log('Buy Order Save to database', data));

// socket.on('sellOrder:save', (data) =>
//     console.log('Sell Order Save to database', data));

// socket.on('buyOrder:update', (data) =>
//     console.log('Buy Order updated to database', data));

// socket.on('sellOrder:update', (data) =>
//     console.log('Sell Order updated to database', data));

// socket.on(`trade:save`, (data) =>
//     console.log('New Trade Order', data));

// socket.emit('tradeHistory', 'BTC_USDT');

// socket.on('tradeHistory', (data)=>
// {
//     console.log('Trading History ',data);
// });

// console.log("Sell order book trading ");
// socket.emit("SellOrderBookTrading", "ETH_BTC");
// socket.on("SellOrderBookTrading", (data) => {
//    console.log("Sell OrderBook Trading", data);
// });

// console.log("buy order book trading ");
// socket.emit("BuyOrderBookTrading", "ETH_BTC");
// socket.on("BuyOrderBookTrading", (data) => {
//    console.log("Buy OrderBook Trading", data);
// });

// console.log("find open order by id ");
// socket.emit("findOpenOrdersById", userid, "ETH_BTC");
// socket.on(userid + "findOpenOrdersById", (data) => {
//    console.log("findOpenOrdersById", data);
// });

// socket.emit("tradeHistoryById", userid, "ETH_BTC");
// socket.on(userid + "tradeHistoryById", (data) => {
//    console.log("tradeHistoryById", data);
// });

// socket.emit("WalletBalance", userid);
// socket.on(userid + "WalletBalance", (data) => {
//    console.log("WalletBalance", data);
// });
// socket.on(`${id}_openOrder`, (data) =>
// {
//     console.log('You open order executed', data);
// });

// socket.emit('coinPrice', coin);
// socket.on('coinPrice', (data)=>
// {
//     console.log('Coin Market ',data);
// });

// setInterval(()=>
// {
//     socket.emit('positionOrders', id);
// },intervalSec+'000');
// socket.on(id+'positionOrders', (data)=>
// {
//     console.log('Position Orders',data);
// });

// socket.emit('findOpenOrdersById', userid);
// socket.on(userid + 'findOpenOrdersById', (data) => {
//     console.log('findOpenOrdersById', data);
// });

// socket.emit('sellWalletBalance', userid,sell);
// socket.on(userid + 'sellWalletBalance', (data) => {
//     console.log('sellWalletBalance', data);
// });

// socket.emit('buyWalletBalance',  userid,buy);
// socket.on(userid + 'buyWalletBalance', (data) => {
//     console.log('buyWalletBalance', data);
// });

// socket.emit('graphData', coin);
// socket.on('graphData', (data)=>
// {
//     console.log('Graph Data ',data);
// });

// socket.emit('orderBookMargin', coin);
// socket.on('orderBookMargin', (data)=>
// {
//     console.log('OrderBook ',data);
// });
