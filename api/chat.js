'use strict';
// Vercel serverless function: POST /api/chat. All logic lives in server/mentor-core.js.
const { createHandler } = require('../server/mentor-core');
module.exports = createHandler();
