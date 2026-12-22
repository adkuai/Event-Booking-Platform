const env = require('../config/env');

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.isOperational ? err.message : 'An unexpected server error occurred.';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier provided.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const first = Object.values(err.errors || {})[0];
    message = first?.message || 'Validation failed.';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with this unique value already exists.';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON request payload.';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload exceeds the allowed size limit.';
  } else if (err.message === 'Origin not allowed by CORS policy') {
    statusCode = 403;
    message = 'Cross-origin request blocked by security policy.';
  }

  if (!env.isProduction && statusCode >= 500) {
    console.error('[Event Booking Platform ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
