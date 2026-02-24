// IMPORT FILES
const key = require("../enums/keyWordsEnum")
const order = require("../controllers/users/order");
const lastPrice = require("../controllers/users/lastPrice");
const orderCancel = require("../controllers/users/canceloOrder");
const jwtVerification = require("../middlewares/authorization");

// IMPORT LIBRARIES
const middleware = require("../middlewares/middleware");
const router = require("express").Router();

// CANCEL ORDER ROUTE
router.post(
   key.cancelOrderRoute,
   jwtVerification.authenticateToken,
   orderCancel.cancelOrder
);

// CREATE ORDER ROUTE
router.post(
   key.createOrderRoute,
   jwtVerification.authenticateToken,
   middleware.validationParams,
   middleware.marketOrdersCheck,
   middleware.checkProMarketPice,
   middleware.checkTradePassword,
   middleware.checkBalance,
   order.order
);

// LAST PRICE ROUTE
router.get(
   key.getLastPriceRoute,
   lastPrice.lastPrice
);

// EXPORT ROUTES
module.exports = router;
