// IMPORT LIBRARIES
const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const key = require("../enums/keyWordsEnum")

// SCHEMA
var pairSchema = new Schema({
   pair: {
      type: String,
      required: true,
   },
   created_at: {
      type: Date,
      required: true,
      default: Date.now,
   },
   updated_at: {
      type: Date,
      required: true,
      default: Date.now,
   },
   isActive: {
      type: Boolean,
      required: true,
      default: true,
   },
});

// EXPORT SCHEMA
module.exports = mongoose.model(key.supportedPairsCollection, pairSchema);