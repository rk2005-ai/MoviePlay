const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const COOKIE_NAME = 'hdplay_token';

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new AppError('JWT_SECRET is not configured on the server', 500);
  return jwt.sign({ sub: user._id, role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (User.getUserByEmail(email)) {
      return next(new AppError('An account with this email already exists', 409));
    }

    const user = User.createUser({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
    });
    res.cookie(COOKIE_NAME, signToken(user), getCookieOptions());
    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: { user: user.toSafeJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const user = User.getUserByEmail(req.body.email, { includeSecrets: true });
    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      return next(new AppError('Invalid email or password', 401));
    }

    res.cookie(COOKIE_NAME, signToken(user), getCookieOptions());
    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: { user: user.toSafeJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Profile fetched',
    data: { user: req.user.toSafeJSON() },
  });
}

async function logout(_req, res) {
  const opts = getCookieOptions();
  res.clearCookie(COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path,
  });
  return res.status(200).json({ success: true, message: 'Logged out successfully', data: {} });
}

async function updateMe(req, res, next) {
  try {
    const user = User.updateUser(req.user._id, { name: req.body.name });
    return res.status(200).json({
      success: true,
      message: 'Profile updated',
      data: { user: user.toSafeJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const user = User.getUserByEmail(req.body.email, { includeSecrets: true });
    let devResetToken;
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      User.updateUser(user._id, {
        resetTokenHash: tokenHash,
        resetTokenExpires: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      });
      if (process.env.NODE_ENV !== 'production') devResetToken = rawToken;
    }
    return res.status(200).json({
      success: true,
      message: 'If an account exists for that email, a password reset token has been generated.',
      data: devResetToken ? { devResetToken } : {},
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const user = User.getUserByResetToken(tokenHash);
    if (!user) return next(new AppError('Invalid or expired password reset token', 400));

    User.updateUser(user._id, {
      passwordHash: await bcrypt.hash(req.body.password, 10),
      resetTokenHash: null,
      resetTokenExpires: null,
    });
    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now sign in.',
      data: {},
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, getMe, logout, updateMe, forgotPassword, resetPassword };
