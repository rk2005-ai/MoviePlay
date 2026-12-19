const User = require('../models/User');
const AppError = require('../utils/AppError');

async function listUsers(_req, res, next) {
  try {
    const items = User.listUsers().map((user) => ({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      watchlistCount: user.watchlist.length,
      historyCount: user.watchHistory.length,
      createdAt: user.createdAt,
    }));
    return res.status(200).json({ success: true, message: 'Users fetched', data: { items } });
  } catch (err) {
    return next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (id === req.user._id && role !== 'admin') {
      return next(new AppError('You cannot remove your own admin privileges', 400));
    }
    const existing = User.getUserById(id);
    if (!existing) return next(new AppError('User not found', 404));
    const user = User.updateUser(id, { role });
    return res.status(200).json({
      success: true,
      message: `Updated user role to ${role}`,
      data: { user: user.toSafeJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listUsers, updateUserRole };
