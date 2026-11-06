const DEFAULT_PORT = 3000;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 100;

function toPositiveInteger(value, fallback) {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

function parseCorsOrigins(corsOrigins) {
  if (!corsOrigins) {
    return [];
  }

  return corsOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function getConfig() {
  return {
    env: process.env.NODE_ENV || 'development',
    port: toPositiveInteger(process.env.PORT, DEFAULT_PORT),
    databaseUrl: process.env.DATABASE_URL,
    corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS),
    rateLimitWindowMs: toPositiveInteger(
      process.env.RATE_LIMIT_WINDOW_MS,
      DEFAULT_RATE_LIMIT_WINDOW_MS
    ),
    rateLimitMaxRequests: toPositiveInteger(
      process.env.RATE_LIMIT_MAX_REQUESTS,
      DEFAULT_RATE_LIMIT_MAX_REQUESTS
    ),
  };
}

module.exports = {
  getConfig,
};
