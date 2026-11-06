const express = require('express');
const { asyncHandler } = require('../middleware/asyncHandler');

function createSystemRouter(systemController) {
  const router = express.Router();

  router.get('/', asyncHandler(systemController.root));
  router.get('/health', asyncHandler(systemController.health));
  router.get('/ready', asyncHandler(systemController.readiness));

  return router;
}

module.exports = {
  createSystemRouter,
};
