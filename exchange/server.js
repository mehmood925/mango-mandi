// IMPORT FILES
const routes = require("./router/userRouter");
const connection = require("./utils/connection");
const {
   insertOrdersInDatabase
} = require("./cron/insertOrdersInDatabase.js")
const {
   updateBuyWalletInDatabase
} = require("./cron/updateBuyWalletInDatabase")
const {
   updateSellWalletInDatabase
} = require("./cron/updateSellWalletInDatabase")
const {
   insertTradesInDatabase
} = require("./cron/insertTradesInDatabase")

// IMPORT LIBRARIES
const express = require("express");
const bodyParser = require("body-parser");
const socket = require("socket.io");
const cors = require("cors");
const Redis = require("ioredis");
const fs = require('fs')

// REDIS CONNECTION
//let client = new Redis()
let client = new Redis({
   host: "127.0.0.1",
   port: 6379,
   username: 'admin',
   password: "d1eb2b56dcefe753f7710570652bb9e6d2ae25b5c6bdbb3ac3a47ba5303dc7e8"
   //password: process.env.redisAdminPass
})

// MONGODB CONNECTION
connection.getConnection();

const app = express();

// PORT DEFINITION
const PORT = process.env.PORT || 12500;

// PIPELINING
app.use(cors());
app.use(
   bodyParser.urlencoded({
      extended: false,
   })
);
app.use(express.static("public"));
app.use(bodyParser.json());
app.use("/api/user/", routes);

// CRON JOBS
insertOrdersInDatabase()
insertTradesInDatabase()
updateBuyWalletInDatabase()
updateSellWalletInDatabase()

// SERVER CONNECTION
var server = app.listen(PORT, () => {
   console.log(`Server running on port ${PORT}`);
});

// EXPORT REDIS CONENCTION
exports.client = client
module.exports = server

// IMPORT SOCKETS
require("./utils/socketio")(socket(server));

//creating files for logs and errors record
try {
   if (!fs.existsSync(__dirname+"/logsFolder")) {
      console.log("creating log folder")
      fs.mkdirSync(__dirname+"/logsFolder")
   }
} catch (error) {
   console.log("ERROR LOG  =====================================================>  SERVER.JS WHILE CREATING FOLDER")
   console.log("ERROR LOG  ====> ", error.message)
}
