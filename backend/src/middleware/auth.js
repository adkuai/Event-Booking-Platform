const env = require('../config/env');
const User = require('../models/User');
const { verifyAccessToken } = require('../utils/jwt');

function extractToken(req) {
  if (req.cookies && req.cookies[env.cookieName]) {
    return req.cookies[env.cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return null;
}

async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in.',
      });
    }

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select('+passwordChangedAt');

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Session is invalid or account is deactivated.',
      });
    }

    if (user.passwordChangedAt && payload.iat) {
      const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (payload.iat < changedAtSeconds) {
        return res.status(401).json({
          success: false,
          message: 'Password was recently changed. Please sign in again.',
        });
      }
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid. Please sign in again.',
    });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }
    return next();
  };
}

module.exports = {
  protect,
  authorize,
};
