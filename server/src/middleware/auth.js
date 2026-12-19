const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

function extractToken(req) {
  if (req.cookies && req.cookies.hdplay_token) return req.cookies.hdplay_token;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) return authHeader.slice(7).trim();
  return null;
}

async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next(new AppError('Authentication required', 401));
    const secret = process.env.JWT_SECRET;
    if (!secret) return next(new AppError('Server authentication is not configured', 500));

    const decoded = jwt.verify(token, secret);
    const user = User.getUserById(decoded.sub);
    if (!user) return next(new AppError('User account no longer exists', 401));
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function optionalAuthenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    const secret = process.env.JWT_SECRET;
    if (token && secret) {
      const decoded = jwt.verify(token, secret);
      req.user = User.getUserById(decoded.sub) || undefined;
    }
    return next();
  } catch {
    return next();
  }
}

module.exports = { authenticate, optionalAuthenticate };
