// IMPORT FILES
const responseEmit = require("../enums/ResponseEmitsEnum")
const key = require("../enums/keyWordsEnum")

// IMPORT LIBRARIES
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// SCHEMA
var walletSchema = new Schema({
   user_id: {
      type: Schema.Types.ObjectId,
      ref: key.UserCollection
   },
   currency: {
      type: String,
      required: true
   },
   symbol: {
      type: String,
      required: true
   },
   file: {
      type: String,
      required: false
   },
   account: {
      type: String,
      default: ""
   },
   address: {
      type: String,
      default: ""
   },
   publicKey: {
      type: String,
      default: ""
   },
   blockHeight: {
      type: Number,
      required: true,
      default: 0
   },
   balance: {
      type: Number,
      required: true,
      default: 0,
      get: roundOff6
   },
   hold_balance: {
      type: Number,
      required: true,
      default: 0,
      get: roundOff6
   },
   tag: {
      type: String,
      required: false
   },
   created_at: {
      type: Date,
      required: true,
      default: Date.now
   },
   updated_at: {
      type: Date,
      required: true,
      default: Date.now
   },
   lockAddress: {
      type: Date,
      required: false
   },
   actualBalance: {
      type: Number,
      required: false
   },
   isActive: {
      type: Boolean,
      required: true,
      default: true
   },
   isDepositActive: {
      type: Boolean,
      default: true
   },
   isWithdrawalActive: {
      type: Boolean,
      default: true
   },
   isTradingActive: {
      type: Boolean,
      default: true
   },
});
// SCHEMA FUNCTION TO ROUND OFF THE BALANCE
function roundOff6(val) {
   let value = Number(Number(val).toFixed(8));
   return value;
}

// SCHEMA POST HOOK FUNCTION
walletSchema.post(key.findOneAndUpdate, function (next) {
   process.emit(responseEmit.balanceUpdate, next);
});

// EXPORT SCHEMA
module.exports = mongoose.model(key.walletCollection, walletSchema);
