const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const OtpToken = require('../models/OtpToken');
const { generateNumericOtp, hashOtp, verifyOtpHash } = require('../utils/crypto');
const { signAccessToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt');
const { sendOtpEmail } = require('../utils/mailer');

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

async function issueOtp({ email, name, purpose, metadata = {} }) {
  const existing = await OtpToken.findOne({ email, purpose }).sort({ createdAt: -1 });
  if (existing) {
    const elapsedSeconds = (Date.now() - existing.lastSentAt.getTime()) / 1000;
    if (elapsedSeconds < env.otpResendCooldownSeconds) {
      const waitSeconds = Math.ceil(env.otpResendCooldownSeconds - elapsedSeconds);
      const err = new Error(`Please wait ${waitSeconds} seconds before requesting a new code.`);
      err.statusCode = 429;
      err.isOperational = true;
      throw err;
    }
  }

  await OtpToken.deleteMany({ email, purpose });

  const otp = generateNumericOtp(6);
  const otpHash = hashOtp(otp, email, purpose);
  const expiresAt = new Date(Date.now() + env.otpExpiresMinutes * 60 * 1000);

  await OtpToken.create({
    email,
    purpose,
    otpHash,
    attempts: 0,
    metadata,
    expiresAt,
    lastSentAt: new Date(),
  });

  const mailResult = await sendOtpEmail({ to: email, name, otp, purpose });
  return {
    expiresInMinutes: env.otpExpiresMinutes,
    previewUrl: !env.isProduction ? mailResult.previewUrl || null : null,
  };
}

async function consumeOtp({ email, purpose, otp, expectedEventId = null }) {
  const record = await OtpToken.findOne({ email, purpose }).select('+otpHash');
  if (!record || record.expiresAt.getTime() < Date.now()) {
    return { valid: false, status: 400, message: 'Verification code is invalid or expired.' };
  }

  if (expectedEventId && String(record.metadata?.eventId || '') !== String(expectedEventId)) {
    return {
      valid: false,
      status: 400,
      message: 'This verification code does not match the selected event.',
    };
  }

  if (record.attempts >= env.otpMaxAttempts) {
    await OtpToken.deleteOne({ _id: record._id });
    return {
      valid: false,
      status: 429,
      message: 'Too many invalid attempts. Please request a new verification code.',
    };
  }

  const matched = verifyOtpHash(otp, record.otpHash, email, purpose);
  if (!matched) {
    record.attempts += 1;
    await record.save();
    const remaining = Math.max(0, env.otpMaxAttempts - record.attempts);
    return {
      valid: false,
      status: 400,
      message:
        remaining > 0
          ? `Incorrect verification code. ${remaining} attempt(s) remaining.`
          : 'Too many invalid attempts. Please request a new verification code.',
    };
  }

  await OtpToken.deleteOne({ _id: record._id });
  return { valid: true };
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });

    if (existing) {
      if (existing.isVerified) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
        });
      }

      // Allow unverified user to refresh their password & receive a new OTP
      existing.name = name;
      existing.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await existing.save();

      const delivery = await issueOtp({
        email: existing.email,
        name: existing.name,
        purpose: 'verify_email',
      });

      return res.status(200).json({
        success: true,
        message: 'Account pending verification. A fresh verification code has been sent.',
        requiresVerification: true,
        email: existing.email,
        ...delivery,
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'user',
      isVerified: false,
    });

    const delivery = await issueOtp({
      email: user.email,
      name: user.name,
      purpose: 'verify_email',
    });

    return res.status(201).json({
      success: true,
      message: 'Account created! Enter the 6-digit verification code sent to your email.',
      requiresVerification: true,
      email: user.email,
      ...delivery,
    });
  } catch (err) {
    return next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Verification code is invalid or expired.',
      });
    }

    const check = await consumeOtp({ email, purpose: 'verify_email', otp });
    if (!check.valid) {
      return res.status(check.status).json({
        success: false,
        message: check.message,
      });
    }

    user.isVerified = true;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully. Welcome to Event Booking Platform!',
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function resendOtp(req, res, next) {
  try {
    const { email, purpose } = req.body;
    const user = await User.findOne({ email });

    let delivery = { expiresInMinutes: env.otpExpiresMinutes, previewUrl: null };
    if (user && user.isActive) {
      if (purpose === 'verify_email' && !user.isVerified) {
        delivery = await issueOtp({ email, name: user.name, purpose: 'verify_email' });
      } else if (purpose === 'reset_password') {
        delivery = await issueOtp({ email, name: user.name, purpose: 'reset_password' });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'If an eligible account exists for this email, a verification code has been sent.',
      ...delivery,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select(
      '+passwordHash +failedLoginAttempts +lockUntil'
    );

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      const minutesLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({
        success: false,
        message: `Account temporarily locked due to repeated failed attempts. Try again in ${minutesLeft} minute(s).`,
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        user.failedLoginAttempts = 0;
      }
      await user.save();

      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        requiresVerification: true,
        email: user.email,
        message: 'Please verify your email address with the OTP before signing in.',
      });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    let delivery = { expiresInMinutes: env.otpExpiresMinutes, previewUrl: null };

    if (user && user.isActive) {
      delivery = await issueOtp({
        email: user.email,
        name: user.name,
        purpose: 'reset_password',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'If an account matches this email, a password reset code has been sent.',
      ...delivery,
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword } = req.body;
    const user = await User.findOne({ email }).select('+failedLoginAttempts +lockUntil +passwordChangedAt');

    if (!user || !user.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Verification code is invalid or expired.',
      });
    }

    const check = await consumeOtp({ email, purpose: 'reset_password', otp });
    if (!check.valid) {
      return res.status(check.status).json({
        success: false,
        message: check.message,
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    user.passwordChangedAt = new Date();
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.isVerified = true;
    await user.save();

    clearAuthCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. Please sign in with your new password.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  issueOtp,
  consumeOtp,
};
