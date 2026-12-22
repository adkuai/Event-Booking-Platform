const crypto = require('crypto');
const env = require('../config/env');

function generateNumericOtp(digits = 6) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

function hashOtp(otp, email, purpose) {
  return crypto
    .createHmac('sha256', env.otpSecret)
    .update(`${String(email).toLowerCase().trim()}:${purpose}:${String(otp).trim()}`)
    .digest('hex');
}

function verifyOtpHash(candidateOtp, storedHash, email, purpose) {
  const candidateHash = hashOtp(candidateOtp, email, purpose);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(String(storedHash || ''), 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function generateBookingCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 1) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `EBP-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

module.exports = {
  generateNumericOtp,
  hashOtp,
  verifyOtpHash,
  generateBookingCode,
};
