/*
Purpose of this code is to reset user wallets when testing transactions.
This code will set balances to 1 million and hold balances to 0. 
*/

// IMPORT FILES
const connection = require("./utils/connection");
const balance = require("./model/walletmodel")
const order = require("./model/ordermodel")
const trade = require("./model/trademodel")

// IMPORT LIBRARIES
const Redis = require("ioredis")
const {
    ObjectId
} = require("mongodb");


// REDIS CONNECTION
let client = new Redis({
    host: "127.0.0.1",
    port: 6379,
    username: 'admin',
    password: "d1eb2b56dcefe753f7710570652bb9e6d2ae25b5c6bdbb3ac3a47ba5303dc7e8"
    //  password: process.env.redisAdminPass
})

// MONGODB CONNECTION
connection.getConnection();

(async function good() {
    try{
        // let req={
        //     body :{ action: 'sell',
        //             amount: '0.001',
        //             buy_currency: 'LTC',
        //             sell_currency: 'BTC',
        //             unit_price: '0.001',
        //             type: 'limit',
        //             pair: 'ETH_BTC',
        //             status: 'open',
        //             tradePassword: 'Developer123@',
        //             user_id: '615aea574b12a1613313fcb3' 
        //         }
        // }

        //         if(req.body.action == 'buy'){
        //             let pair = req.body.pair.split("_")
        //             let baseCurrency = pair[1]
        //             let actionCurrency = pair[0]
        //             if(baseCurrency == req.body.sell_currency && actionCurrency == req.body.buy_currency){
        //                 console.log("success")
        //             }
        //             else{
        //                 console.log("invalid pair")
        //             }
        //         }
        //         if(req.body.action == 'sell'){
        //             let pair = req.body.pair.split("_")
        //             let baseCurrency = pair[1]
        //             let actionCurrency = pair[0]
        //             if(baseCurrency == req.body.buy_currency && actionCurrency == req.body.sell_currency){
        //                 console.log("success")
        //             }
        //             else{
        //                 console.log("invalid pair")
        //             }
        //         }

        
  
        // await balance.updateMany({ // mehmood
        //     user_id: ObjectId("615c48e24b12a1613314a6ed"),
        // }, {
        //     $set: {
        //         balance: 1000,
        //         hold_balance: 0
        //     }
        // });
    // await balance.updateMany({pm
    //     user_id: ObjectId("612c679ed913fab94974e1db"),
    // }, {
    //     $set: {
    //         balance: 1000000,
    //         hold_balance: 0
    //     }
    // });

    // await balance.updateMany({
    //     user_id: ObjectId("61309ace215382283b5de676"),
    // }, {
    //     $set: {
    //         balance: 1000000,
    //         hold_balance: 0
    //     }
    // });

    // await balance.updateMany({
    //     user_id: ObjectId("61309ae0215382283b5de677"),
    // }, {
    //     $set: {
    //         balance: 1000000,
    //         hold_balance: 0
    //     }
    // });

    // await balance.updateMany({
    //     user_id: ObjectId("614446b40484ea81c1b43809"),
    // }, {
    //     $set: {
    //         balance: 1000000,
    //         hold_balance: 0
    //     }
    // });

    await balance.updateMany({
        user_id: ObjectId("615c48e24b12a1613314a6ed"),
    }, {
        $set: {
            balance: 1000,
            hold_balance: 0
        }
    });
    
        await order.deleteMany();
        await trade.deleteMany();
        await client.flushall()    
    }

    catch(error){
        console.log("DB RESET FAILED: ", error.meessage)
    }

    console.log("done")
    process.exit(0)
})()
