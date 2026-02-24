// IMPORT FILES
const responseEmit = require("../enums/ResponseEmitsEnum")

// IMPORT LIBRARIES
const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const key = require("../enums/keyWordsEnum")

// SCHEMA
var tradeSchema = new Schema({
   fee: {
      type: Number,
      required: false,
      default: 0
   },
   type: {
      type: String,
      required: false
   },
   price: {
      type: Number,
      required: true,
      default: 0
   }, //done
   amount: {
      type: String,
      required: true,
      default: 0
   }, //done
   maker_id: {
      type: String,
      required: true
   }, //done
   taker_id: {
      type: String,
      required: true
   }, //done
   maker_order_id: {
      type: String,
      required: true
   }, //done
   taker_order_id: {
      type: String,
      required: true
   }, //done
   currency_pair: {
      type: String,
      required: true
   }, //done
   created_at: {
      type: Date,
      required: false,
      default: Date.now
   },
});
tradeSchema.post(key.save, function (next) {
   process.emit(responseEmit.tradeSave, this);
});

// EXPORT SCHEMA
module.exports = mongoose.model(key.tradeCollection, tradeSchema);