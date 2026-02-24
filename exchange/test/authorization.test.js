// // IMPORT FILES
// const server = require("../server")
// const responseCode = require("../enums/ResponseCodesEnum");
// const responseMessage = require("../enums/ResponseMessagesEnum")

// // IMPORT LIBRARIES
// const chai = require("chai");
// const expect = chai.expect;
// chai.use(require('sinon-chai'));
// const sinon = require("sinon");
// const request = require("supertest")
// const jwt = require("jsonwebtoken");
// describe("AUTHORIZATION", function () {

//     describe("\tCREATE ORDER", function () {


//         it("\t\tInvalid Token", (done) => {
//             let token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiI2MTJjNjdiZGQ5MTNmYWI5NDk3NGUxZGMiLCJuYW1lIjoiSm9obiBEb2UiLCJpYXQiOjE1MTYyMzkwMjJ9.ERR07IaNUBDvP-S0I0953ggo2Pqff2f_u9VnQXYoMqA"
//             request(server)
//                 .post("/api/user/createorder")
//                 .set({
//                     "authorization": token
//                 }).expect(responseCode.BADREQUEST)
//                 .end((err, res) => {
//                     expect(res.body).to.have.property('message').to.be.a("string").to.equal("invalid signature")
//                     expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.BADREQUEST)
//                     done(err)
//                 })
//         }).timeout(5000)

//         it("\t\tEmpty or No Token", (done) => {
//             let token = ""
//             request(server)
//                 .post("/api/user/createorder")
//                 .set({
//                     "authorization": token
//                 }).expect(responseCode.BADREQUEST)
//                 .end((err, res) => {
//                     expect(res.body).to.have.property('message').to.be.a("string").to.equal("You are not authorized to access the content on this page.")
//                     expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.BADREQUEST)
//                     done(err)
//                 })
//         }).timeout(5000)
//     })

//     describe("\tCancel ORDER", function () {


//         it("\t\tInvalid Token", (done) => {
//             let token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiI2MTJjNjdiZGQ5MTNmYWI5NDk3NGUxZGMiLCJuYW1lIjoiSm9obiBEb2UiLCJpYXQiOjE1MTYyMzkwMjJ9.ERR07IaNUBDvP-S0I0953ggo2Pqff2f_u9VnQXYoMqA"
//             request(server)
//                 .post("/api/user/cancelorder")
//                 .set({
//                     "authorization": token
//                 }).expect(responseCode.BADREQUEST)
//                 .end((err, res) => {
//                     expect(res.body).to.have.property('message').to.be.a("string").to.equal("invalid signature")
//                     expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.BADREQUEST)
//                     done(err)
//                 })
//         }).timeout(5000)

//         it("\t\tEmpty or No Token", (done) => {
//             let token = ""
//             request(server)
//                 .post("/api/user/cancelorder")
//                 .set({
//                     "authorization": token
//                 }).expect(responseCode.BADREQUEST)
//                 .end((err, res) => {
//                     expect(res.body).to.have.property('message').to.be.a("string").to.equal("You are not authorized to access the content on this page.")
//                     expect(res.body).to.have.property('code').to.be.a("number").to.equal(responseCode.BADREQUEST)
//                     done(err)
//                 })
//         }).timeout(5000)
//     })


// })
