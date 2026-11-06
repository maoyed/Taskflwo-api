const { Pool } = require('pg');

function createPool(config) {
  return new Pool({
    connectionString: config.databaseUrl,
    ssl:
      config.env === 'production'
        ? {
            rejectUnauthorized: false,
          }
        : false,
  });
}

module.exports = {
  createPool,
};
