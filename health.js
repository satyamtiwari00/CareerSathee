'use strict';
// Vercel serverless function: GET /api/health. Tells the app whether the Mentor is set up. Never returns the key.
const { createHealthHandler } = require('../server/mentor-core');
module.exports = createHealthHandler();
