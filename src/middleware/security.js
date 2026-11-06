const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

function createCorsMiddleware(corsOrigins) {
  if (!corsOrigins.length) {
    return cors();
  }

  return cors({
    origin(origin, callback) {
      if (!origin || corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Not allowed by CORS'));
    },
  });
}

function createRateLimiter(config) {
  return rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMaxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        message: 'تم تجاوز الحد المسموح من الطلبات، حاول لاحقاً',
      },
    },
  });
}

function applySecurityMiddleware(app, config) {
  app.use(helmet());
  app.use(createCorsMiddleware(config.corsOrigins));
  app.use(createRateLimiter(config));
}

module.exports = {
  applySecurityMiddleware,
};
