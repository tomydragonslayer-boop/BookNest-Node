const AppError = require('../utils/AppError');

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    next(new AppError('Authentication is required', 401));
    return;
  }

  if (!['admin', 'superadmin'].includes(req.user.role)) {
    next(new AppError('Admin access is required', 403));
    return;
  }

  next();
};

const requireSuperAdmin = (req, res, next) => {
  if (!req.user) {
    next(new AppError('Authentication is required', 401));
    return;
  }

  if (req.user.role !== 'superadmin') {
    next(new AppError('Superadmin access is required', 403));
    return;
  }

  next();
};

module.exports = requireAdmin;
module.exports.requireSuperAdmin = requireSuperAdmin;
