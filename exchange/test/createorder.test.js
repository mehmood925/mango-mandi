// IMPORT FILES
const server = require("../server")
const balance = require("../model/walletmodel")
const redisQueries = require("../utils/redisQueries")
const utils = require("../utils/utils");
const responseCode = require("../enums/ResponseCodesEnum");
const responseMessage = require("../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const chai = require("chai");
const expect = chai.expect;
chai.use(require('sinon-chai'));
const sinon = require("sinon");
const request = require("supertest")

/*
  1.  Required Information is Invalid or Missing
  2.  Invalid Order Type
  3.  Buy Order => Not Enough Balance
  4.  Buy Order => No Orders found for match
  5.  Buy Order => Prices didn't match
  6.  Buy Order => Equal Amount
  7.  Buy Order => Order Amount > Matching Amount
  8.  Buy Order => Order Amount < Matching Amount
  9.  Sell Order => Not Enough Balance
  10. Sell Order => No Orders founf for match
  11. Sell Order => Prices didn't match
  12. Sell Order => Equal Amount
  13. Sell Order => Order Amount > Matching Amount
  14. Sell Order => Order Amount < Matching Amount
  
*/


// TEST FUNCTION

describe("CREATE ORDER", function () {

  describe("\tINVALID INPUTS", function () {


    /* TEST 1 =>>>  Required Information is Invalid or Missing */
    it("\t\tRequired Information is Invalid or Missing", (done) => {
      let body = {
        action: 100
      }
      request(server)
        .post("/api/user/createorder")
        .send(body)
        .expect(responseCode.BADREQUEST)
        .end((err, res) => {
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.weAreSorryToInformYouThatThereWreSomeLogicalErrors)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.BADREQUEST)
          done(err)
        })
    }).timeout(10000)



    /* TEST 2 =>>>  Invalid Order Type*/
    it("\t\tInvalid Order Type", (done) => {
      let body = {
        user_id: "612c67bdd913fab94974e1dc",
        action: "by",
        amount: 12,
        unit_price: 10,
        sell_currency: "BTC",
        buy_currency: "ETH",
        pair: "ETH_BTC",
        status: "open"
      }
      request(server)
        .post("/api/user/createorder")
        .send(body)
        .expect(responseCode.BADREQUEST)
        .end((err, res) => {
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.weAreSorryToInformYouThatThereWreSomeLogicalErrors)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.BADREQUEST)
          done(err)
        })
    }).timeout(10000)

  })




  describe("\tBUY ORDER", function () {

    let globalBodyBuy = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "buy",
      amount: 12,
      unit_price: 20,
      sell_currency: "BTC",
      buy_currency: "ETH",
      pair: "ETH_BTC",
      status: "open"
    }
    let greaterAmountBodyBuy = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "buy",
      amount: 15,
      unit_price: 20,
      sell_currency: "BTC",
      buy_currency: "ETH",
      pair: "ETH_BTC",
      status: "open"
    }
    let lesserAmountBodyBuy = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "buy",
      amount: 10,
      unit_price: 20,
      sell_currency: "BTC",
      buy_currency: "ETH",
      pair: "ETH_BTC",
      status: "open"
    }
    let buyPriceBody = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "buy",
      amount: 12,
      unit_price: 10,
      sell_currency: "BTC",
      buy_currency: "ETH",
      pair: "ETH_BTC",
      status: "open"
    }
    let sellPriceBody = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "sell",
      amount: 12,
      unit_price: 25,
      sell_currency: "ETH",
      buy_currency: "BTC",
      pair: "ETH_BTC",
      status: "open"
    }
    let globalFetchedOrderSell = [
      '{ \
    "_id":"613f334c82936d36feea3fb3", \
    "user_id": "612c67bdd913fab94974e1dc", \
    "action": "sell",\
    "buy_currency": "BTC", \
    "sell_currency": "ETH", \
    "pair": "ETH_BTC", \
    "amount": 12, \
    "status": "open", \
    "unit_price": 15, \
    "fee": "0.5", \
    "filled_amount": "0", \
    "total_amount": "1500", \
    "close_time": "2021-09-13T11:10:32.293Z", \
    "created_at": "2021-09-13T11:10:32.293Z", \
    "updated_at": "2021-09-13T11:10:32.293Z", \
    "deleted_at": "2021-09-13T11:10:32.293Z" \
  }'
    ]

    /* TEST 3 =>>>  Buy Order => Not Enough Balance */
    it("\t\tBuy Order => Not Enough Balance", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(false)
      request(server)
        .post("/api/user/createorder")
        .send(globalBodyBuy)
        .expect(responseCode.INTERNALSERVERERROR)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.thereIsNotEnoughBalanceInYourAccount)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.INTERNALSERVERERROR)
          stub.restore()
          done(err)
        })
    }).timeout(10000)




    /* TEST 4 =>>>  Buy Order => No Orders found for match*/
    it("\t\tBuy Order => No Orders found for match", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const getbuyDataTest = sinon.stub(redisQueries, 'getbuyDataTest').resolves(null)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      request(server)
        .post("/api/user/createorder")
        .send(globalBodyBuy)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(getbuyDataTest).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('Message').to.be.a("string").to.equal(responseMessage.NoOrdersToMatchYetWaiting)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getbuyDataTest.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)


    /* TEST 5 =>>>  Buy Order: Price does not match*/
    it("\t\tBuy Order: Price does not match", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const getbuyDataTest = sinon.stub(redisQueries, 'getbuyDataTest').resolves(globalFetchedOrderSell)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      request(server)
        .post("/api/user/createorder")
        .send(buyPriceBody)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(getbuyDataTest).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getbuyDataTest.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 6 =>>>  Buy Order => Equal Amount */
    it("\t\tBuy Order => Equal Amount", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const getbuyDataTest = sinon.stub(redisQueries, 'getbuyDataTest').resolves(globalFetchedOrderSell)
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const removeData = sinon.stub(redisQueries, 'removeData').resolves(1)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const trading = sinon.stub(utils, 'trading').resolves(true)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      request(server)
        .post("/api/user/createorder")
        .send(globalBodyBuy)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(getbuyDataTest).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(removeData).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(trading).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderFilledAmount').to.be.a("number").to.equal(12)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderFilledAmount').to.be.a("number").to.equal(12)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getbuyDataTest.restore()
          remove.restore()
          removeData.restore()
          trading.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 7 =>>>  Buy Order => Order Amount > Matching Amount*/
    it("\t\tBuy Order => Order Amount > Matching Amount", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const getbuyDataTest = sinon.stub(redisQueries, 'getbuyDataTest')
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const removeData = sinon.stub(redisQueries, 'removeData').resolves(1)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const trading = sinon.stub(utils, 'trading').resolves(true)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      getbuyDataTest.onCall(0).resolves(globalFetchedOrderSell);
      getbuyDataTest.onCall(1).resolves(null);
      request(server)
        .post("/api/user/createorder")
        .send(greaterAmountBodyBuy)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(getbuyDataTest).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(removeData).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(trading).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderStatus').to.be.a("string").to.equal("partial_filled")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderAmount').to.be.a("number").to.equal(3)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderFilledAmount').to.be.a("number").to.equal(12)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderFilledAmount').to.be.a("number").to.equal(12)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getbuyDataTest.restore()
          remove.restore()
          removeData.restore()
          trading.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 8 =>>>  Buy Order => Order Amount < Matching Amount*/
    it("\t\tBuy Order => Order Amount < Matching Amount", (done) => {
      const findOneAndUpdate = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const getbuyDataTest = sinon.stub(redisQueries, 'getbuyDataTest')
      const getsellDataTest = sinon.stub(redisQueries, 'getsellDataTest').resolves(null)
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const removeData = sinon.stub(redisQueries, 'removeData').resolves(1)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const trading = sinon.stub(utils, 'trading').resolves(true)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      getbuyDataTest.onCall(0).resolves(globalFetchedOrderSell);
      getbuyDataTest.onCall(1).resolves(null);
      request(server)
        .post("/api/user/createorder")
        .send(lesserAmountBodyBuy)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(findOneAndUpdate).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(getbuyDataTest).to.have.been.called;
          expect(getsellDataTest).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(removeData).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(trading).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderFilledAmount').to.be.a("number").to.equal(10)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderStatus').to.be.a("string").to.equal("partial_filled")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderAmount').to.be.a("number").to.equal(2)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderFilledAmount').to.be.a("number").to.equal(10)
          findOneAndUpdate.restore()
          addDataCron.restore()
          addData.restore()
          getbuyDataTest.restore()
          getsellDataTest.restore()
          remove.restore()
          removeData.restore()
          trading.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)

  })

  describe("\tSELL ORDER", function () {

    let globalBodySell = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "sell",
      amount: 12,
      unit_price: 15,
      sell_currency: "ETH",
      buy_currency: "BTC",
      pair: "ETH_BTC",
      status: "open"
    }
    let greaterAmountBodySell = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "sell",
      amount: 15,
      unit_price: 15,
      sell_currency: "ETH",
      buy_currency: "BTC",
      pair: "ETH_BTC",
      status: "open"
    }
    let lesserAmountBodySell = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "sell",
      amount: 10,
      unit_price: 15,
      sell_currency: "ETH",
      buy_currency: "BTC",
      pair: "ETH_BTC",
      status: "open"
    }
    let priceNotMatchSell = {
      user_id: "612c67bdd913fab94974e1dc",
      action: "sell",
      amount: 12,
      unit_price: 25,
      sell_currency: "ETH",
      buy_currency: "BTC",
      pair: "ETH_BTC",
      status: "open"
    }
    let globalFetchedOrderBuy = [
      '{ \
    "_id":"613f334c82936d36feea3fb3", \
    "user_id": "612c67bdd913fab94974e1dc", \
    "action": "buy",\
    "buy_currency": "ETH", \
    "sell_currency": "BTC", \
    "pair": "ETH_BTC", \
    "amount": 12, \
    "status": "open", \
    "unit_price": 20, \
    "fee": "0.5", \
    "filled_amount": "0", \
    "total_amount": "1500", \
    "close_time": "2021-09-13T11:10:32.293Z", \
    "created_at": "2021-09-13T11:10:32.293Z", \
    "updated_at": "2021-09-13T11:10:32.293Z", \
    "deleted_at": "2021-09-13T11:10:32.293Z" \
  }'
    ]

    /* TEST 9 =>>>  Sell Order: Not Enough Balance*/
    it("\t\tSell Order: Not Enough Balance", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(false)
      request(server)
        .post("/api/user/createorder")
        .send(globalBodySell)
        .expect(responseCode.INTERNALSERVERERROR)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.thereIsNotEnoughBalanceInYourAccount)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.INTERNALSERVERERROR)
          stub.restore()
          done(err)
        })
    }).timeout(10000)




    /* TEST 10 =>>>  Sell Order => No Orders found for match*/
    it("\t\tSell Order => No Orders found for match", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const getsellDataTest = sinon.stub(redisQueries, 'getsellDataTest').resolves(null)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      request(server)
        .post("/api/user/createorder")
        .send(globalBodySell)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(getsellDataTest).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('Message').to.be.a("string").to.equal(responseMessage.NoOrdersToMatchYetWaiting)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getsellDataTest.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)


    /* TEST 11 =>>>  Sell Order: Price does not match*/
    it("\t\tSell Order: Price does not match", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const getsellDataTest = sinon.stub(redisQueries, 'getsellDataTest').resolves(globalFetchedOrderBuy)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      request(server)
        .post("/api/user/createorder")
        .send(priceNotMatchSell)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(getsellDataTest).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getsellDataTest.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 12 =>>>  Sell Order => Equal Amount*/
    it("\t\tSell Order => Equal Amount", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const getsellDataTest = sinon.stub(redisQueries, 'getsellDataTest').resolves(globalFetchedOrderBuy)
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const removeData = sinon.stub(redisQueries, 'removeData').resolves(1)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const trading = sinon.stub(utils, 'trading').resolves(true)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      request(server)
        .post("/api/user/createorder")
        .send(globalBodySell)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(getsellDataTest).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(removeData).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(trading).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderFilledAmount').to.be.a("number").to.equal(12)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderFilledAmount').to.be.a("number").to.equal(12)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getsellDataTest.restore()
          remove.restore()
          removeData.restore()
          trading.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 13 =>>>  Sell Order => Order Amount > Matching Amount*/
    it("\t\tSell Order => Order Amount > Matching Amount", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const getsellDataTest = sinon.stub(redisQueries, 'getsellDataTest')
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const removeData = sinon.stub(redisQueries, 'removeData').resolves(1)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const trading = sinon.stub(utils, 'trading').resolves(true)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      getsellDataTest.onCall(0).resolves(globalFetchedOrderBuy);
      getsellDataTest.onCall(1).resolves(null);
      request(server)
        .post("/api/user/createorder")
        .send(greaterAmountBodySell)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(getsellDataTest).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(removeData).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(trading).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderStatus').to.be.a("string").to.equal("partial_filled")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderAmount').to.be.a("number").to.equal(3)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderFilledAmount').to.be.a("number").to.equal(12)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderFilledAmount').to.be.a("number").to.equal(12)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getsellDataTest.restore()
          remove.restore()
          removeData.restore()
          trading.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 14 =>>>  Sell Order => Order Amount < Matching Amount*/
    it("\t\tSell Order => Order Amount < Matching Amount", (done) => {
      const stub = sinon.stub(balance, 'findOneAndUpdate').resolves(true)
      const addDataCron = sinon.stub(redisQueries, 'addDataCron').resolves(false)
      const getsellDataTest = sinon.stub(redisQueries, 'getsellDataTest')
      const getbuyDataTest = sinon.stub(redisQueries, 'getbuyDataTest').resolves(null)
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const removeData = sinon.stub(redisQueries, 'removeData').resolves(1)
      const addData = sinon.stub(redisQueries, 'addData').resolves(false)
      const trading = sinon.stub(utils, 'trading').resolves(true)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      getsellDataTest.onCall(0).resolves(globalFetchedOrderBuy);
      getsellDataTest.onCall(1).resolves(null);
      request(server)
        .post("/api/user/createorder")
        .send(lesserAmountBodySell)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(stub).to.have.been.called;
          expect(addDataCron).to.have.been.called;
          expect(getbuyDataTest).to.have.been.called;
          expect(getsellDataTest).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(removeData).to.have.been.called;
          expect(addData).to.have.been.called;
          expect(trading).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveSuccessfullyPlacedYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderStatus').to.be.a("string").to.equal("complete")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderAmount').to.be.a("number").to.equal(0)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('orderFilledAmount').to.be.a("number").to.equal(10)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderStatus').to.be.a("string").to.equal("partial_filled")
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderAmount').to.be.a("number").to.equal(2)
          expect(res.body).to.have.property('data').to.be.an("object").to.have.property('crossOrderFilledAmount').to.be.a("number").to.equal(10)
          stub.restore()
          addDataCron.restore()
          addData.restore()
          getbuyDataTest.restore()
          getsellDataTest.restore()
          remove.restore()
          removeData.restore()
          trading.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)

  })

})
