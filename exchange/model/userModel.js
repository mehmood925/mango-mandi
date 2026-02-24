// IMPORT FILES
const key = require("../enums/keyWordsEnum")

// IMPORT LIBRARIES
const mongoose = require("mongoose");
const Bcrypt = require("bcrypt");


// SCHEMA
var UserSchema = new mongoose.Schema({
   Email: {
      type: String,
      default: "",
   },
   userName: {
      type: String,
      default: "",
      require: true,
   },
   FirstName: {
      type: String,
      default: "",
   },
   LastName: {
      type: String,
      default: "",
   },
   Password: {
      type: String,
      default: "",
   },
   Country: {
      type: String,
      Default: "",
   },
   AntiPhishingCode: {
      type: String,
      default: "",
   },
   AntiPhishingStatus: {
      type: Boolean,
      default: false,
   },
   PhoneNumber: {
      type: String,
      default: "",
   },
   IsSmsVerified: {
      type: Boolean,
      default: false,
   },
   sms_verify_key: {
      type: String,
      default: 0,
   },
   IsEmailVerified: {
      type: Boolean,
      default: false,
   },
   TradePasswordStatus: {
      type: Boolean,
      default: false,
   },
   TradePassword: {
      type: String,
      default: "",
   },
   IsKycVerified: {
      type: String,
      default: "",
   },
   IsBlocked: {
      type: String,
      default: key.isBlocked,
   },
   Coupon: {
      type: String,
      default: "",
   },
   ReferralLink: {
      type: String,
      default: "",
   },
   ReferralCount: {
      type: Number,
      default: 0,
   },
   IsReferred: {
      type: Boolean,
      default: false,
   },
   SuppliedReferral: {
      type: String,
      default: "",
   },
   SuppliedCoupon: {
      type: String,
      default: "",
   },
   AmountInETH: {
      type: Number,
      default: 0,
   },
   AmountInETHERC: {
      type: Number,
      default: 0,
   },
   WithdrawalLimitETH: {
      type: Number,
      default: 2,
   },
   WithdrawalLimitBTC: {
      type: Number,
      default: 2,
   },
   WithdrawalLimitDASH: {
      type: Number,
      default: 2,
   },
   WithdrawalLimitLTC: {
      type: Number,
      default: 2,
   },
   WithdrawalLimitETHERC: {
      type: Number,
      default: "2",
   },
   TimeStampERC: {
      type: Number,
   },
   TimeStampBTC: {
      type: Number,
   },
   TimeStampLTC: {
      type: Number,
   },
   TimeStampDASH: {
      type: Number,
   },
   TimeStampETH: {
      type: Number,
   },
   CreatedOnUTC: {
      type: Date,
      default: Date.now,
   },
   UserTier: {
      type: String,
      default: key.userTierDefault,
   },
   kycLevel: {
      type: String,
      default: key.kycLevelDefault,
   },
   twoFAStatus: {
      type: Boolean,
      default: false,
   },
   twoFAFormattedKey: {
      type: String,
      default: "",
   },
   toTpUri: {
      type: String,
      default: "",
   },
   kycVerificationToken: {
      type: String,
      default: "",
   },
});

// SCHEMA FUNCTION
UserSchema.methods.verifyPassword = function (ConfirmPassword, Password) {
   return new Promise(function (resolve, reject) {
      try {
         Bcrypt.compare(Password, ConfirmPassword, (err, result) => {
            if (result)
               resolve(true);
            else
               resolve(false);
         });
      } catch (e) {
         reject(e);
      }
   });
};

// EXPORT SCHEMA
module.exports = mongoose.model(key.UserCollection, UserSchema);