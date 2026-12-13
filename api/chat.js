'use strict';
const { createHandler } = require('../server/mentor-core');
const { isSignedIn } = require('../server/account-core');
const chat = createHandler();
module.exports = async function signedInChat(req, res) {
  if (isSignedIn(req)) return chat(req, res);
  res.statusCode = 401;
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.end(JSON.stringify({error:'Sign in again to use AI Mentor.',code:'SIGN_IN_REQUIRED'}));
};
