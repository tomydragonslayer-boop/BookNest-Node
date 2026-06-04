const AppError = require('../utils/AppError');

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    next(new AppError('Authentication is required', 401));
    return;
  }

  if (req.user.role !== 'admin') {
    next(new AppError('Admin access is required', 403));
    return;
  }

  next();
};

module.exports = requireAdmin;
