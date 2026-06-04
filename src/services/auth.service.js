const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const AppError = require('../utils/AppError');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const logger = require('../utils/logger');
const emailService = require('./email.service');

const publicUserSelect = '-password -refreshTokenHash -refreshTokenExpiresAt';

const getPublicUserById = async (userId) => {
  const user = await User.findById(userId)
    .select(publicUserSelect)
    .lean();

  return user;
};

const buildTokenPayload = (user) => ({
  id: user._id.toString(),
  role: user.role
});

const getRefreshTokenExpiration = (refreshToken) => {
  const decodedToken = jwt.decode(refreshToken);

  if (!decodedToken || !decodedToken.exp) {
    throw new AppError('Refresh token expiration could not be determined', 500);
  }

  return new Date(decodedToken.exp * 1000);
};

const issueTokensForUser = async (user) => {
  const payload = buildTokenPayload(user);
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  const refreshTokenExpiresAt = getRefreshTokenExpiration(refreshToken);

  user.setRefreshToken(refreshToken, refreshTokenExpiresAt);
  await user.save();

  return {
    accessToken,
    refreshToken
  };
};

const register = async (userInput) => {
  const existingUser = await User.findOne({ email: userInput.email })
    .select(publicUserSelect)
    .lean();

  if (existingUser) {
    logger.warn('Registration rejected for duplicate email', {
      email: userInput.email
    });

    throw new AppError('Email is already registered', 409);
  }

  const user = await User.create(userInput);
  const tokens = await issueTokensForUser(user);
  const publicUser = await getPublicUserById(user._id);

  logger.info('User registered successfully', {
    userId: user._id.toString(),
    email: user.email
  });

  emailService.sendWelcomeEmail(publicUser).catch((error) => {
    logger.error('Welcome email failed', {
      userId: user._id.toString(),
      email: user.email,
      message: error.message
    });
  });

  return {
    user: publicUser,
    ...tokens
  };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email })
    .select('+password +refreshTokenHash +refreshTokenExpiresAt');

  if (!user || !user.isActive) {
    logger.warn('Login failed', {
      email,
      reason: 'user_not_found_or_inactive'
    });

    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    logger.warn('Login failed', {
      email,
      reason: 'invalid_password'
    });

    throw new AppError('Invalid email or password', 401);
  }

  const tokens = await issueTokensForUser(user);
  const publicUser = await getPublicUserById(user._id);

  logger.info('Login successful', {
    userId: user._id.toString(),
    email: user.email
  });

  return {
    user: publicUser,
    ...tokens
  };
};

const logout = async (userId) => {
  const user = await User.findById(userId)
    .select('+refreshTokenHash +refreshTokenExpiresAt');

  if (!user) {
    throw new AppError('User not found', 404);
  }

  user.clearRefreshToken();
  await user.save();

  logger.info('User logged out', {
    userId: user._id.toString()
  });
};

const getCurrentUser = async (userId) => {
  const user = await getPublicUserById(userId);

  if (!user || !user.isActive) {
    throw new AppError('User not found', 404);
  }

  return user;
};

const refreshAccessToken = async (refreshToken) => {
  let decodedToken;

  try {
    decodedToken = verifyRefreshToken(refreshToken);
  } catch (error) {
    logger.warn('Refresh token verification failed', {
      reason: error.name
    });

    throw error;
  }

  const user = await User.findById(decodedToken.id)
    .select('+refreshTokenHash +refreshTokenExpiresAt');

  if (!user || !user.isActive) {
    throw new AppError('User is no longer active or does not exist', 401);
  }

  const tokenMatchesStoredHash = user.compareRefreshToken(refreshToken);
  const tokenIsExpiredInDatabase = user.refreshTokenExpiresAt
    ? user.refreshTokenExpiresAt.getTime() <= Date.now()
    : true;

  if (!tokenMatchesStoredHash || tokenIsExpiredInDatabase) {
    logger.warn('Refresh token rejected', {
      userId: user._id.toString(),
      reason: tokenMatchesStoredHash ? 'expired_in_database' : 'hash_mismatch'
    });

    user.clearRefreshToken();
    await user.save();

    throw new AppError('Invalid refresh token', 401);
  }

  const tokens = await issueTokensForUser(user);
  const publicUser = await getPublicUserById(user._id);

  logger.info('Refresh token rotated successfully', {
    userId: user._id.toString()
  });

  return {
    user: publicUser,
    ...tokens
  };
};

module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
  refreshAccessToken
};
