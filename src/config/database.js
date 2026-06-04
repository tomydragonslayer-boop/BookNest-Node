const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

const connectDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new AppError('MONGODB_URI is not configured', 500);
  }

  try {
    const connection = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000
    });

    logger.info('MongoDB connection established', {
      host: connection.connection.host,
      database: connection.connection.name
    });

    return connection;
  } catch (error) {
    logger.error('MongoDB connection failed', {
      message: error.message,
      stack: error.stack
    });

    throw error;
  }
};

const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB connection closed');
  }
};

module.exports = {
  connectDatabase,
  disconnectDatabase
};
