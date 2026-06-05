require('../src/config/loadEnv')();

try {
  require('node:dns/promises').setServers(['1.1.1.1', '8.8.8.8']);
} catch {
  // DNS server overrides are best-effort in serverless runtimes.
}

const mongoose = require('mongoose');
const app = require('../app');
const { connectDatabase } = require('../src/config/database');
const logger = require('../src/utils/logger');

const getGlobalCache = () => {
  if (!global.booknestDatabase) {
    global.booknestDatabase = {
      promise: null
    };
  }

  return global.booknestDatabase;
};

const ensureDatabaseConnection = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const cache = getGlobalCache();

  if (!cache.promise) {
    cache.promise = connectDatabase().catch((error) => {
      cache.promise = null;
      throw error;
    });
  }

  await cache.promise;
};

module.exports = async (req, res) => {
  try {
    await ensureDatabaseConnection();
    return app(req, res);
  } catch (error) {
    logger.error('Serverless request failed before Express handled it', {
      message: error.message,
      stack: error.stack
    });

    return res.status(500).json({
      success: false,
      message: 'API server failed to start',
      errors: []
    });
  }
};
