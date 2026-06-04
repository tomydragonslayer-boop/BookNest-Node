require("node:dns/promises").setServers(["1.1.1.1", "8.8.8.8"]);

const path = require('path');
require('dotenv').config({
  path: path.resolve(__dirname, '..', '.env')
});
require('dotenv').config();

const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./src/config/database');
const logger = require('./src/utils/logger');

const port = process.env.PORT || 4999;
let server;

const closeHttpServer = async () => {
  if (!server) {
    return;
  }

  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
};

const shutdown = async (exitCode) => {
  try {
    await closeHttpServer();
    await disconnectDatabase();
    logger.info('Application shutdown completed');
    process.exit(exitCode);
  } catch (error) {
    logger.error('Application shutdown failed', {
      message: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
};

const startServer = async () => {
  await connectDatabase();

  server = app.listen(port, () => {
    logger.info(`Server started on port ${port}`, {
      port,
      environment: process.env.NODE_ENV || 'development'
    });
  });
};

process.on('unhandledRejection', async (error) => {
  logger.error('Unhandled promise rejection', {
    message: error.message,
    stack: error.stack
  });

  await shutdown(1);
});

process.on('uncaughtException', async (error) => {
  logger.error('Uncaught exception', {
    message: error.message,
    stack: error.stack
  });

  await shutdown(1);
});

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received');
  await shutdown(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received');
  await shutdown(0);
});

startServer();

module.exports = {
  startServer,
  shutdown
};
