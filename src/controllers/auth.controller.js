const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const register = asyncHandler(async (req, res) => {
  const authResult = await authService.register(req.body);

  return sendSuccess(res, 201, 'User registered successfully', authResult);
});

const login = asyncHandler(async (req, res) => {
  const authResult = await authService.login(req.body);

  return sendSuccess(res, 200, 'Login successful', authResult);
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user._id);

  return sendSuccess(res, 200, 'Logout successful');
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id);

  return sendSuccess(res, 200, 'Current user retrieved successfully', user);
});

const refreshToken = asyncHandler(async (req, res) => {
  const authResult = await authService.refreshAccessToken(req.body.refreshToken);

  return sendSuccess(res, 200, 'Token refreshed successfully', authResult);
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  refreshToken
};
