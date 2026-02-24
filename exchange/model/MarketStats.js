// IMPORT LIBRARIES
const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const key = require("../enums/keyWordsEnum")

// SCHEMA
var marketStatSchema = new Schema({
	pair: {
		type: String,
		required: true
	},
	coinname: {
		type: String
	},
	symbol: {
		type: String
	},
	type: {
		type: String
	},
	pairtype: {
		type: String,
		required: true
	},
	last_price: {
		type: Number,
		required: true,
		default: 0
	},
	day_high: {
		type: Number,
		required: true,
		default: 0
	},
	day_low: {
		type: Number,
		required: true,
		default: 0
	},
	top_bid: {
		type: Number,
		max: 20,
		required: true,
		default: 0
	},
	top_ask: {
		type: Number,
		max: 20,
		required: true,
		default: 0
	},
	volume_to: {
		type: Number,
		required: true,
		default: 0
	},
	volume_from: {
		type: Number,
		required: true,
		default: 0
	},
	growth_ratio: {
		type: Number,
		required: true,
		default: 0
	},
	today: {
		type: Date,
		required: false,
		default: Date.now
	},
	status: {
		type: String,
		required: true,
		default: key.market_default_status
	},
	volume: {
		type: Number,
		default: 0
	},
	change: {
		type: Number,
		default: 0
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
	}
});

// EXPORT SCHEMA
module.exports = mongoose.model(key.marketStatsCollection, marketStatSchema);