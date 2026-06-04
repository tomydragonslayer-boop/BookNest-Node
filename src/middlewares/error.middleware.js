const multer = require('multer');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

const createFieldErrors = (validationError) => {
  return Object.values(validationError.errors).map((error) => ({
    field: error.path,
    message: error.message
  }));
};

const createDuplicateKeyErrors = (error) => {
  return Object.keys(error.keyValue || {}).map((field) => ({
    field,
    message: `${field} already exists`
  }));
};

const normalizeError = (error) => {
  if (error instanceof AppError && error.isOperational) {
    return error;
  }

  if (error.name === 'CastError') {
    return new AppError('Invalid ID format', 400);
  }

  if (error.code === 11000) {
    return new AppError('Resource already exists', 409, createDuplicateKeyErrors(error));
  }

  if (error.name === 'ValidationError') {
    return new AppError('Validation failed', 422, createFieldErrors(error));
  }

  if (error.name === 'JsonWebTokenError') {
    return new AppError('Invalid token', 401);
  }

  if (error.name === 'TokenExpiredError') {
    return new AppError('Token has expired', 401);
  }

  if (error instanceof multer.MulterError) {
    return new AppError(error.message, 400);
  }

  return error;
};

const errorMiddleware = (error, req, res, next) => {
  const normalizedError = normalizeError(error);
  const isDevelopment = process.env.NODE_ENV === 'development';
  const statusCode = normalizedError.statusCode || 500;
  const isOperational = normalizedError.isOperational === true;
  const message = isOperational || isDevelopment
    ? normalizedError.message
    : 'Internal server error';
  const errors = Array.isArray(normalizedError.errors) ? normalizedError.errors : [];

  if (!isOperational || statusCode >= 500) {
    logger.error('Unhandled application error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message: normalizedError.message,
      stack: normalizedError.stack
    });
  }

  const response = {
    success: false,
    message,
    errors
  };

  if (isDevelopment && normalizedError.stack) {
    response.stack = normalizedError.stack;
  }

  return res.status(statusCode).json(response);
};

module.exports = errorMiddleware;
