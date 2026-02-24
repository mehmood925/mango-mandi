/*
Purpose of this code is to check user wallets when testing transactions.
This Code can be used when connected remotely to magnus server as mongoDB compass cannot have access to database. 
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
    try {
        let orderLen = await order.count()
        let tradeLen = await trade.count()
        console.log("ORDER: ", orderLen)
        console.log("TRADE: ", tradeLen)
        let user1 = await balance.find({
            user_id: ObjectId("615c48e24b12a1613314a6ed"),
        });

        // let user2 = await balance.find({
        //     user_id: ObjectId("612c679ed913fab94974e1db"),
        // });

        // let user3 = await balance.find({
        //     user_id: ObjectId("61309ace215382283b5de676"),
        // });

        // let user4 = await balance.find({
        //     user_id: ObjectId("61309ae0215382283b5de677"),
        // });

        // let user5 = await balance.find({
        //     user_id: ObjectId("614446b40484ea81c1b43809"),
        // });

        // let user6 = await balance.find({
        //     user_id: ObjectId("614c2d5c9648ff65b0366517"),
        // });

        console.log("USER 1")
        console.log("\tBTC")
        console.log("\t\tBALANCE",user1[0].balance)
        console.log("\t\tHOLD   ",user1[0].hold_balance)
        console.log("\tETH")
        console.log("\t\tBALANCE",user1[1].balance)
        console.log("\t\tHOLD   ",user1[1].hold_balance)
        // console.log("\nUSER 2")
        // console.log("\tBTC")
        // console.log("\t\tBALANCE",user2[0].balance)
        // console.log("\t\tHOLD   ",user2[0].hold_balance)
        // console.log("\tETH")
        // console.log("\t\tBALANCE",user2[1].balance)
        // console.log("\t\tHOLD   ",user2[1].hold_balance)
        // console.log("\nUSER 3")
        // console.log("\tBTC")
        // console.log("\t\tBALANCE",user3[0].balance)
        // console.log("\t\tHOLD   ",user3[0].hold_balance)
        // console.log("\t\tBALANCE",user3[1].balance)
        // console.log("\t\tHOLD   ",user3[1].hold_balance)
        // console.log("\nUSER 4")
        // console.log("\tBTC")
        // console.log("\t\tBALANCE",user4[0].balance)
        // console.log("\t\tHOLD   ",user4[0].hold_balance)
        // console.log("\t\tBALANCE",user4[1].balance)
        // console.log("\t\tHOLD   ",user4[1].hold_balance)
        // console.log("\nUSER 5")
        // console.log("\tBTC")
        // console.log("\t\tBALANCE",user5[0].balance)
        // console.log("\t\tHOLD   ",user5[0].hold_balance)
        // console.log("\t\tBALANCE",user5[1].balance)
        // console.log("\t\tHOLD   ",user5[1].hold_balance)
        // console.log("\nUSER 6")
        // console.log("\tBTC")
        // console.log("\t\tBALANCE",user6[0].balance)
        // console.log("\t\tHOLD   ",user6[0].hold_balance)
        // console.log("\t\tBALANCE",user6[1].balance)
        // console.log("\t\tHOLD   ",user6[1].hold_balance)



        console.log("done")
        process.exit(0)

    } catch (err) {
        coonsole.log(err.message)
    }
})()
