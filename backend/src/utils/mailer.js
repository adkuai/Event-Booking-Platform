const nodemailer = require('nodemailer');
const env = require('../config/env');
const escapeHtml = require('./escapeHtml');

let cachedTransporter = null;
let usingTestAccount = false;

function hasRealSmtpConfig() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (hasRealSmtpConfig()) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
      tls: {
        minVersion: 'TLSv1.2',
      },
    });
    return cachedTransporter;
  }

  if (env.isProduction) {
    throw new Error(
      '[Event Booking Platform] SMTP credentials are required in production to deliver emails.'
    );
  }

  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    usingTestAccount = true;
    console.info(
      '[Event Booking Platform] SMTP not configured. Using Ethereal development test inbox for outgoing emails.'
    );
    return cachedTransporter;
  } catch {
    console.info(
      '[Event Booking Platform] SMTP not configured and Ethereal unavailable. Development emails will be logged to console only.'
    );
    return null;
  }
}

function wrapEmailLayout(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(15,23,42,0.04);">
    <div style="padding:20px 28px;border-bottom:1px solid #e2e8f0;background:linear-gradient(135deg,#eef2ff,#ffffff);">
      <span style="font-size:18px;font-weight:700;color:#312e81;letter-spacing:-0.02em;">Event Booking Platform</span>
    </div>
    <div style="padding:28px;">
      ${bodyHtml}
    </div>
    <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      This is an automated security notification from Event Booking Platform. If you did not initiate this request, you can safely ignore this message.
    </div>
  </div>
</body>
</html>`;
}

async function sendEmail({ to, subject, html, text, devHint }) {
  const transporter = await getTransporter();
  if (!transporter) {
    if (!env.isProduction) {
      console.log(`[Event Booking Platform DEV MAIL] To: ${to} | Subject: ${subject}`);
      if (devHint) console.log(`[Event Booking Platform DEV MAIL] ${devHint}`);
    }
    return { delivered: true, mode: 'dev-console' };
  }

  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  let previewUrl = null;
  if (usingTestAccount && !env.isProduction) {
    previewUrl = nodemailer.getTestMessageUrl(info) || null;
    if (previewUrl) {
      console.log(`[Event Booking Platform DEV MAIL] Preview URL: ${previewUrl}`);
    }
    if (devHint) {
      console.log(`[Event Booking Platform DEV MAIL] ${devHint}`);
    }
  }

  return { delivered: true, mode: usingTestAccount ? 'ethereal' : 'smtp', previewUrl };
}

async function sendOtpEmail({ to, name, otp, purpose }) {
  const purposeLabels = {
    verify_email: 'Verify Your Email Address',
    booking: 'Confirm Your Event Booking Request',
    reset_password: 'Reset Your Account Password',
  };
  const label = purposeLabels[purpose] || 'Verification Code';

  const safeName = escapeHtml(name || 'Member');
  const safeOtp = escapeHtml(otp);
  const expires = env.otpExpiresMinutes;

  const html = wrapEmailLayout(
    label,
    `<h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">${escapeHtml(label)}</h1>
     <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
       Hello ${safeName}, use the one-time verification code below to continue on Event Booking Platform.
     </p>
     <div style="margin:20px 0;padding:18px;border-radius:12px;background:#eef2ff;border:1px solid #c7d2fe;text-align:center;">
       <span style="font-size:30px;font-weight:800;letter-spacing:0.35em;color:#3730a3;font-family:monospace;">${safeOtp}</span>
     </div>
     <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
       This code expires in <strong>${expires} minutes</strong>. Never share this code with anyone. Our team will never ask for your verification code.
     </p>`
  );

  const text = `Hello ${name || 'Member'}, your Event Booking Platform verification code for "${label}" is: ${otp}. It expires in ${expires} minutes. Do not share it with anyone.`;

  return sendEmail({
    to,
    subject: `${label} — Event Booking Platform`,
    html,
    text,
    devHint: !env.isProduction ? `OTP (${purpose}) for ${to}: ${otp}` : undefined,
  });
}

async function sendBookingStatusEmail({ to, name, booking, event, status }) {
  const isConfirmed = status === 'confirmed';
  const isPending = status === 'pending';
  const heading = isConfirmed
    ? 'Booking Confirmed'
    : isPending
    ? 'Booking Request Received'
    : status === 'cancelled'
    ? 'Booking Cancelled'
    : 'Booking Request Update';

  const statusColor = isConfirmed ? '#059669' : isPending ? '#4f46e5' : '#dc2626';
  const statusBg = isConfirmed ? '#ecfdf5' : isPending ? '#eef2ff' : '#fef2f2';

  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(booking.totalAmount);

  const eventDate = new Date(event.date).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const html = wrapEmailLayout(
    heading,
    `<div style="display:inline-block;padding:6px 12px;border-radius:999px;background:${statusBg};color:${statusColor};font-size:12px;font-weight:700;margin-bottom:14px;text-transform:uppercase;">
       ${escapeHtml(status)}
     </div>
     <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">${escapeHtml(heading)}</h1>
     <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
       Hello ${escapeHtml(name)}, here is the summary for your booking on Event Booking Platform.
     </p>
     <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
       <tr><td style="padding:10px 14px;font-size:13px;color:#64748b;border-bottom:1px solid #e2e8f0;">Booking Code</td><td style="padding:10px 14px;font-size:13px;font-weight:700;color:#0f172a;text-align:right;border-bottom:1px solid #e2e8f0;font-family:monospace;">${escapeHtml(booking.bookingCode)}</td></tr>
       <tr><td style="padding:10px 14px;font-size:13px;color:#64748b;border-bottom:1px solid #e2e8f0;">Event</td><td style="padding:10px 14px;font-size:13px;font-weight:600;color:#0f172a;text-align:right;border-bottom:1px solid #e2e8f0;">${escapeHtml(event.title)}</td></tr>
       <tr><td style="padding:10px 14px;font-size:13px;color:#64748b;border-bottom:1px solid #e2e8f0;">Date & Time</td><td style="padding:10px 14px;font-size:13px;color:#0f172a;text-align:right;border-bottom:1px solid #e2e8f0;">${escapeHtml(eventDate)} • ${escapeHtml(event.time)}</td></tr>
       <tr><td style="padding:10px 14px;font-size:13px;color:#64748b;border-bottom:1px solid #e2e8f0;">Venue</td><td style="padding:10px 14px;font-size:13px;color:#0f172a;text-align:right;border-bottom:1px solid #e2e8f0;">${escapeHtml(event.venue)}, ${escapeHtml(event.city)}</td></tr>
       <tr><td style="padding:10px 14px;font-size:13px;color:#64748b;border-bottom:1px solid #e2e8f0;">Tickets</td><td style="padding:10px 14px;font-size:13px;color:#0f172a;text-align:right;border-bottom:1px solid #e2e8f0;">${escapeHtml(booking.quantity)}</td></tr>
       <tr><td style="padding:10px 14px;font-size:13px;color:#64748b;">Total Amount</td><td style="padding:10px 14px;font-size:14px;font-weight:700;color:#312e81;text-align:right;">${escapeHtml(formattedAmount)}</td></tr>
     </table>
     ${
       booking.adminNote
         ? `<p style="margin:16px 0 0;padding:12px 14px;background:#f1f5f9;border-radius:10px;font-size:13px;color:#334155;"><strong>Note:</strong> ${escapeHtml(booking.adminNote)}</p>`
         : ''
     }`
  );

  const text = `${heading}: Booking ${booking.bookingCode} for ${event.title} (${eventDate} at ${event.time}). Tickets: ${booking.quantity}. Total: ${formattedAmount}. Status: ${status}.`;

  return sendEmail({
    to,
    subject: `${heading} (${booking.bookingCode}) — Event Booking Platform`,
    html,
    text,
  });
}

module.exports = {
  sendOtpEmail,
  sendBookingStatusEmail,
};
