// IMPORT FILES
const responseEmit = require("../enums/ResponseEmitsEnum")
const key = require("../enums/keyWordsEnum")

// IMPORT LIBRARIES
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// SCHEMA
var orderSchema = new mongoose.Schema({
   _id: {
      type: Schema.Types.ObjectId
   },
   user_id: {
      type: Schema.Types.ObjectId,
      required: true
   },
   type: {
      type: String,
      required: false
   },
   action: {
      type: String,
      required: true
   },
   buy_currency: {
      type: String,
      required: true
   },
   sell_currency: {
      type: String,
      required: true
   },
   pair: {
      type: String,
      required: true
   },
   total_amount: {
      type: Number,
      required: true,
      default: 0
   },
   amount: {
      type: Number,
      required: true,
      default: 0
   },
   filled_amount: {
      type: Number,
      required: false,
      default: 0
   },
   fee: {
      type: Number,
      required: false,
      default: 0
   },
   unit_price: {
      type: Number,
      required: false,
      default: 0
   },
   status: {
      type: String,
      required: true,
      default: key.order_default_status
   },
   close_time: {
      type: Date,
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
   deleted_at: {
      type: Date,
      required: false
   },
}, {
   _id: true,
});

// POST HOOK FUNCTIONS
orderSchema.post(key.save, function (next) {
   if (this.action === key.action_buy) process.emit(responseEmit.buyOrderSave, this);
   else process.emit(responseEmit.sellOrderSave, this);
});

orderSchema.post(key.findOneAndUpdate, function (next) {
   if (next.action === key.action_buy) process.emit(responseEmit.buyOrderSave, next);
   else process.emit(responseEmit.sellOrderSave, next);
});

// EXPORT SCHEMA
module.exports = mongoose.model(key.orderCollection, orderSchema);
