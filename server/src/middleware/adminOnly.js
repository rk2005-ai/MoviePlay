const AppError = require('../utils/AppError');

function adminOnly(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }
  if (req.user.role !== 'admin') {
    return next(new AppError('Admin privileges required', 403));
  }
  return next();
}

module.exports = { adminOnly };
