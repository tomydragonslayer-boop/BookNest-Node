const jwt = require('jsonwebtoken');
const AppError = require('./AppError');

const getRequiredSecret = (secret, secretName) => {
  if (!secret) {
    throw new AppError(`${secretName} is not configured`, 500);
  }

  return secret;
};

const getAccessTokenSecret = () => {
  return getRequiredSecret(process.env.JWT_SECRET || process.env.APP_SECRET, 'JWT_SECRET');
};

const getRefreshTokenSecret = () => {
  if (!process.env.JWT_REFRESH_SECRET && !process.env.APP_REFRESH_SECRET && process.env.APP_SECRET) {
    return `${process.env.APP_SECRET}:refresh`;
  }

  return getRequiredSecret(
    process.env.JWT_REFRESH_SECRET || process.env.APP_REFRESH_SECRET,
    'JWT_REFRESH_SECRET'
  );
};

const signAccessToken = (payload) => {
  const secret = getAccessTokenSecret();

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

const signRefreshToken = (payload) => {
  const secret = getRefreshTokenSecret();

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d'
  });
};

const verifyAccessToken = (token) => {
  const secret = getAccessTokenSecret();

  return jwt.verify(token, secret);
};

const verifyRefreshToken = (token) => {
  const secret = getRefreshTokenSecret();

  return jwt.verify(token, secret);
};

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
};
