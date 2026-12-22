const crypto = require('crypto');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

function getRequiredSecret(name, minLength = 32) {
  const value = process.env[name];
  if (value && value.length >= minLength && !value.startsWith('replace_with_')) {
    return value;
  }

  if (isProduction) {
    throw new Error(
      `[Event Booking Platform] Security Error: ${name} must be set to a strong random value (at least ${minLength} characters) in production.`
    );
  }

  const ephemeral = crypto.randomBytes(48).toString('hex');
  console.warn(
    `[Event Booking Platform] Warning: ${name} is missing or weak. Using a temporary secret for this development session.`
  );
  return ephemeral;
}

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/event-booking-platform',
  allowedOrigins,
  jwtSecret: getRequiredSecret('JWT_SECRET', 32),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  otpSecret: getRequiredSecret('OTP_SECRET', 32),
  otpExpiresMinutes: Math.max(2, Math.min(30, Number(process.env.OTP_EXPIRES_MINUTES) || 10)),
  otpMaxAttempts: Math.max(3, Math.min(10, Number(process.env.OTP_MAX_ATTEMPTS) || 5)),
  otpResendCooldownSeconds: Math.max(
    15,
    Math.min(300, Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60)
  ),
  cookieSecure: isProduction || process.env.COOKIE_SECURE === 'true',
  cookieName: 'ebp_auth',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '"Event Booking Platform" <no-reply@example.com>',
  },
};

module.exports = env;
