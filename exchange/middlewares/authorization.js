// IMPORT FILES
const Config = require("../config");
const key = require("../enums/keyWordsEnum")
const responseCode = require("../enums/ResponseCodesEnum");
const responseMessage = require("../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const jwt = require("jsonwebtoken");

// FUNCTION

// THIS FUNCTION AUTHENTICATES THE CLIENT BASED ON THE PROVIDED JSON WEB TOKEN
// IF AUTHENTICATED, IT LETS THE CODE FLOW GO TO NEXT FUNCTION IN PIPELINE AND IF FAILS, IT SENDS THE FAILURE RESPONSE CODE
var authenticateToken = function (req, res, next) {
   try {
      //console.log("\n\n-----------------------------------------------------------------------------------AUTHORIZATION FUNCTION")
      //console.log("-----------------------------------------------------------------------------------BODY")
      //console.log(req.body)
      //console.log("-----------------------------------------------------------------------------------")
      if (req.headers && req.headers.authorization) {
         // VERIFIES THE JSON WEB TOKEN WITH SECRET KEY
         //console.log("-----------------------------------------------------------------------------------VERIFYING TOKEN")
         jwt.verify(req.headers.authorization, Config.secret, (err, decoded) => {
            if (err) {
               //console.log("-----------------------------------------------------------------------------------COULD NOT VERIFY SIGN IN TOKEN")
               if (err.message.includes(key.jwt_expired)) {
                  console.log("ERROR LOG  =====================================================>  AUTHORIZATION.JS JWT EXPIRED")
                  return res.status(responseCode.BADREQUEST).json({
                     code: responseCode.BADREQUEST,
                     message: responseMessage.yourSessionHasBeenTimedOutPleaseLoginToContinue,
                  });
               }
               console.log("ERROR LOG  =====================================================>  AUTHORIZATION.JS SOME ERROR WHILE AUTHENTICATING JWT")
               return res.status(responseCode.BADREQUEST).json({
                  code: responseCode.BADREQUEST,
                  message: err.message
               });
            }
            req.body.user_id = decoded.UserId;
            //console.log("-----------------------------------------------------------------------------------AUTHORIZATION PASSED")
            next();
         });
      } else { // IF JSON WEB TOKEN IS IS NOT PROVIDED THEN THROWS A BAD REQUEST CODE RESPONSE
         console.log("ERROR LOG  =====================================================>  AUTHORIZATION.JS JWT NOT PROVIDED")
         return res.status(responseCode.BADREQUEST).json({
            code: responseCode.BADREQUEST,
            message: responseMessage.youAreNotAuthorizedToAccessTheContentOnThisPage,
         });
      }
   } catch (error) {
      console.log("ERROR LOG  =====================================================>  AUTHORIZATION.JS CATCH BBLOCK")
      console.log("ERROR LOG  ====> ", error.message)
      return res.status(responseCode.BADREQUEST).json({
         code: responseCode.BADREQUEST,
         message: responseMessage.youAreNotAuthorizedToAccessTheContentOnThisPage,
      });
   }

};

// EXPORT FUNCTION
module.exports = {
   authenticateToken,
};
