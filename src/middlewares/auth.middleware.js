const User = require('../models/user.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/jwt');
const logger = require('../utils/logger');

const getBearerToken = (authorizationHeader) => {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return null;
  }

  return authorizationHeader.split(' ')[1];
};

const authenticate = asyncHandler(async (req, res, next) => {
  const token = getBearerToken(req.headers.authorization);

  if (!token) {
    throw new AppError('Authentication token is required', 401);
  }

  let decodedToken;

  try {
    decodedToken = verifyAccessToken(token);
  } catch (error) {
    logger.warn('Invalid authentication token', {
      reason: error.name,
      path: req.originalUrl
    });

    throw error;
  }

  const user = await User.findById(decodedToken.id)
    .select('-password -refreshTokenHash -refreshTokenExpiresAt')
    .lean();

  if (!user || !user.isActive) {
    throw new AppError('User is no longer active or does not exist', 401);
  }

  req.user = user;
  next();
});

module.exports = authenticate;
