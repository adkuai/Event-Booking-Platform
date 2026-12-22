const { z } = require('zod');

const requestBookingOtpSchema = z.object({
  eventId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid event identifier.'),
});

const createBookingSchema = z.object({
  eventId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid event identifier.'),
  quantity: z.coerce
    .number()
    .int()
    .min(1, 'You must book at least 1 ticket.')
    .max(10, 'You can book up to 10 tickets per request.'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Verification code must be exactly 6 digits.'),
});

const reviewBookingSchema = z.object({
  status: z.enum(['confirmed', 'rejected'], {
    message: 'Status must be confirmed or rejected.',
  }),
  adminNote: z.string().trim().max(300).optional().default(''),
});

module.exports = {
  requestBookingOtpSchema,
  createBookingSchema,
  reviewBookingSchema,
};
