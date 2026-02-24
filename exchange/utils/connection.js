// IMPORT FILES
const config = require("../config");
const key = require("../enums/keyWordsEnum")

// IMPORT LIBRARIES
const mongoose = require("mongoose");

// CONNECTION FUNCTION
function getConnection() {
   const dbUri = config.mongo_uri;
   try {
      mongoose.connect(dbUri, {
         useNewUrlParser: true,
         useUnifiedTopology: true,
      });
      // CONNECTION EVENTS WHEN SUCCESSFULLY CONNECTED
      mongoose.connection.on(key.mongoose_connected, function () {
         console.log(key.mongooseDefaultConnectionOpenTo, key.database);
      });

      // IF CONNECTION THROWS AN ERROR
      mongoose.connection.on(key.mongoose_error, function (err) {
         console.log(key.mongooseDefualtConnectionError + err);
      });
      // IF CONNECTION IS DISCONNECTED
      mongoose.connection.on(key.mongoose_disconnected, function () {
         console.log(key.mongooseDefaultConnectionDisconnected);
      });

   } catch (error) {
      console.log("ERROR LOG  =====================================================>  ",key.errorConnectingToTheDatabase)
      console.log("ERROR LOG  ====> ", error.message)
   }
}

// EXPORT CONNECTION FUNCTION
module.exports = {
   getConnection,
};
