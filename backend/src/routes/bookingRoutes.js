const express = require('express');
const bookingController = require('../controllers/bookingController');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { otpLimiter, bookingLimiter } = require('../middleware/rateLimit');
const { objectIdParamSchema } = require('../validators/eventSchemas');
const {
  requestBookingOtpSchema,
  createBookingSchema,
  reviewBookingSchema,
} = require('../validators/bookingSchemas');

const router = express.Router();

router.use(protect);

router.post(
  '/request-otp',
  otpLimiter,
  validate(requestBookingOtpSchema),
  bookingController.requestBookingOtp
);
router.post('/', bookingLimiter, validate(createBookingSchema), bookingController.createBooking);
router.get('/my', bookingController.getMyBookings);
router.patch(
  '/:id/cancel',
  bookingLimiter,
  validate(objectIdParamSchema, 'params'),
  bookingController.cancelMyBooking
);

// Admin booking management routes
router.get('/', authorize('admin'), bookingController.listAllBookings);
router.patch(
  '/:id/review',
  authorize('admin'),
  validate(objectIdParamSchema, 'params'),
  validate(reviewBookingSchema),
  bookingController.reviewBooking
);

module.exports = router;
