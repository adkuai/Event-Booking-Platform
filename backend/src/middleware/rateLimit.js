const rateLimit = require('express-rate-limit');

const standardConfig = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
};

const apiLimiter = rateLimit({
  ...standardConfig,
  windowMs: 15 * 60 * 1000,
  max: 250,
  message: {
    success: false,
    message: 'Too many requests. Please wait a few minutes and try again.',
  },
});

const authLimiter = rateLimit({
  ...standardConfig,
  windowMs: 15 * 60 * 1000,
  max: 25,
  skipSuccessfulRequests: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

const otpLimiter = rateLimit({
  ...standardConfig,
  windowMs: 15 * 60 * 1000,
  max: 12,
  message: {
    success: false,
    message: 'Too many verification code requests. Please try again later.',
  },
});

const bookingLimiter = rateLimit({
  ...standardConfig,
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: 'Too many booking requests. Please slow down and try again.',
  },
});

module.exports = {
  apiLimiter,
  authLimiter,
  otpLimiter,
  bookingLimiter,
};
