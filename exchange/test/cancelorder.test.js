// IMPORT FILES
const server = require("../server")
const order = require("../model/ordermodel")
const balance = require("../model/walletmodel")
const redisQueries = require("../utils/redisQueries")
const responseCode = require("../enums/ResponseCodesEnum");
const responseMessage = require("../enums/ResponseMessagesEnum")

// IMPORT LIBRARIES
const chai = require("chai");
const expect = chai.expect;
chai.use(require('sinon-chai'));
const sinon = require("sinon");
const request = require("supertest")
const jwt = require("jsonwebtoken");

/*
  1.  Required Information is Invalid or Missing
  2.  No orders found for cancellation
  3.  Technical error occured. Could not remove order from sorted set
  4.  we could not update order status
  5.  We could not update your wallet
  6.  Your Order Has been Cancelled
*/


// TEST FUNCTION
describe("CANCEL ORDER", function () {


  describe("\tINVALID INPUTS", function () {

    /* TEST 1 =>>>  Required Information is Invalid or Missing */
    it("\t\tRequired Information is Invalid or Missing", (done) => {
      let body = {
        userid: 100,
        orderId: 123
      }
      request(server)
        .post("/api/user/cancelorder")
        .send(body)
        .expect(responseCode.BADREQUEST)
        .end((err, res) => {
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.InvalidInputsProvidedPleaseFillTheFormAccurately)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.BADREQUEST)
          done(err)
        })
    }).timeout(10000)

  })

  describe("\tORDER CANCELLATION", function () {

    let globalBody = {
      user_id: "612c67bdd913fab94974e1dc",
      orderId: "612c67bdd913fab94974e1dc"
    }
    let orderFound = {
      total_amount: 12,
      amount: 12,
      filled_amount: 0,
      fee: 0.5,
      unit_price: 100,
      status: 'open',
      _id: "6141d0029123f13076184a5c",
      user_id: "612c67bdd913fab94974e1dc",
      action: 'buy',
      buy_currency: 'ETH',
      sell_currency: 'BTC',
      pair: 'ETH_BTC',
      close_time: "2021-09-15T10:50:42.003Z",
      created_at: "2021-09-15T10:50:42.003Z",
      updated_at: "2021-09-15T10:50:42.003Z",
      deleted_at: "2021-09-15T10:50:42.003Z"
    }


    /* TEST 2 =>>>  No orders found for cancellation*/
    it("\t\tNo orders found for cancellation", (done) => {
      const findById = sinon.stub(order, 'findById').resolves(false)
      request(server)
        .post("/api/user/cancelorder")
        .send(globalBody)
        .expect(responseCode.NOTFOUND)
        .end((err, res) => {
          expect(findById).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.weCouldNotFindAnyOrderForCancellation)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.NOTFOUND)
          findById.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 3 =>>>  Technical error occured. Could not remove order from sorted set*/
    it("\t\tTechnical error occured. Could not remove order from sorted set", (done) => {
      const findById = sinon.stub(order, 'findById').resolves(orderFound)
      const remove = sinon.stub(redisQueries, 'remove').resolves(0)
      request(server)
        .post("/api/user/cancelorder")
        .send(globalBody)
        .expect(responseCode.INTERNALSERVERERROR)
        .end((err, res) => {
          expect(findById).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.someTechnicalErrorOccuredPleaseContactSupport)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.INTERNALSERVERERROR)
          findById.restore()
          remove.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 4 =>>>  we could not update order status*/
    it("\t\tWe could not update order status", (done) => {
      const findById = sinon.stub(order, 'findById').resolves(orderFound)
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const findOneAndUpdate = sinon.stub(order, 'findOneAndUpdate').resolves(null)
      request(server)
        .post("/api/user/cancelorder")
        .send(globalBody)
        .expect(responseCode.INTERNALSERVERERROR)
        .end((err, res) => {
          expect(findById).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(findOneAndUpdate).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.weCouldNotUpdateOrderStatus)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.INTERNALSERVERERROR)
          findById.restore()
          remove.restore()
          findOneAndUpdate.restore()
          done(err)
        })
    }).timeout(10000)




    /* TEST 5 =>>>  We could not update your wallet*/
    it("\t\tWe could not update your wallet", (done) => {
      const findById = sinon.stub(order, 'findById').resolves(orderFound)
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const findOneAndUpdate = sinon.stub(order, 'findOneAndUpdate').resolves(orderFound)
      const balancefindOneAndUpdate = sinon.stub(balance, 'findOneAndUpdate').resolves(null)
      request(server)
        .post("/api/user/cancelorder")
        .send(globalBody)
        .expect(responseCode.INTERNALSERVERERROR)
        .end((err, res) => {
          expect(findById).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(findOneAndUpdate).to.have.been.called;
          expect(balancefindOneAndUpdate).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.weCouldNotFindYourWallet)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.INTERNALSERVERERROR)
          findById.restore()
          remove.restore()
          findOneAndUpdate.restore()
          balancefindOneAndUpdate.restore()
          done(err)
        })
    }).timeout(10000)



    /* TEST 6 =>>>  Your Order Has been Cancelled*/
    it("\t\tYour Order Has been Cancelled", (done) => {
      const findById = sinon.stub(order, 'findById').resolves(orderFound)
      const remove = sinon.stub(redisQueries, 'remove').resolves(1)
      const findOneAndUpdate = sinon.stub(order, 'findOneAndUpdate').resolves(orderFound)
      const balancefindOneAndUpdate = sinon.stub(balance, 'findOneAndUpdate').resolves(1)
      const processEmit = sinon.stub(process, 'emit').resolves(1)
      request(server)
        .post("/api/user/cancelorder")
        .send(globalBody)
        .expect(responseCode.SUCCESS)
        .end((err, res) => {
          expect(findById).to.have.been.called;
          expect(remove).to.have.been.called;
          expect(findOneAndUpdate).to.have.been.called;
          expect(balancefindOneAndUpdate).to.have.been.called;
          expect(processEmit).to.have.been.called;
          expect(res.body).to.have.property('message').to.be.a("string").to.equal(responseMessage.youHaveCancelledYourOrder)
          expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.SUCCESS)
          findById.restore()
          remove.restore()
          findOneAndUpdate.restore()
          balancefindOneAndUpdate.restore()
          processEmit.restore()
          done(err)
        })
    }).timeout(10000)
  })
})
