const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { generateBookingCode } = require('../utils/crypto');
const { sendBookingStatusEmail } = require('../utils/mailer');
const { issueOtp, consumeOtp } = require('./authController');

async function requestBookingOtp(req, res, next) {
  try {
    const { eventId } = req.body;
    const event = await Event.findById(eventId);

    if (!event || event.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Selected event is unavailable for booking.',
      });
    }

    if (event.availableSeats < 1) {
      return res.status(400).json({
        success: false,
        message: 'Sorry, this event is currently sold out.',
      });
    }

    const delivery = await issueOtp({
      email: req.user.email,
      name: req.user.name,
      purpose: 'booking',
      metadata: { eventId: event._id },
    });

    return res.status(200).json({
      success: true,
      message: `A 6-digit verification code has been sent to ${req.user.email}.`,
      ...delivery,
    });
  } catch (err) {
    return next(err);
  }
}

async function createBooking(req, res, next) {
  try {
    const { eventId, quantity, otp } = req.body;

    const eventCheck = await Event.findById(eventId);
    if (!eventCheck || eventCheck.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Selected event is unavailable for booking.',
      });
    }

    if (eventCheck.availableSeats < quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${eventCheck.availableSeats} seat(s) remain for this event.`,
      });
    }

    const otpCheck = await consumeOtp({
      email: req.user.email,
      purpose: 'booking',
      otp,
      expectedEventId: eventId,
    });

    if (!otpCheck.valid) {
      return res.status(otpCheck.status).json({
        success: false,
        message: otpCheck.message,
      });
    }

    // Atomic conditional seat reservation prevents race conditions & overbooking
    const reservedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: 'active',
        availableSeats: { $gte: quantity },
      },
      {
        $inc: { availableSeats: -quantity },
      },
      { new: true }
    );

    if (!reservedEvent) {
      return res.status(409).json({
        success: false,
        message: 'Not enough seats left. Please try a smaller quantity.',
      });
    }

    // Server-side authoritative pricing (never trust client-submitted totals)
    const unitPrice = reservedEvent.price;
    const totalAmount = Number((unitPrice * quantity).toFixed(2));

    let booking;
    try {
      booking = await Booking.create({
        bookingCode: generateBookingCode(),
        user: req.user._id,
        event: reservedEvent._id,
        quantity,
        unitPrice,
        totalAmount,
        status: 'pending',
        otpVerifiedAt: new Date(),
      });
    } catch (createErr) {
      // Roll back seat reservation if booking creation fails
      await Event.updateOne({ _id: reservedEvent._id }, { $inc: { availableSeats: quantity } });
      throw createErr;
    }

    sendBookingStatusEmail({
      to: req.user.email,
      name: req.user.name,
      booking,
      event: reservedEvent,
      status: 'pending',
    }).catch(() => {});

    const populated = await Booking.findById(booking._id).populate(
      'event',
      'title category date time venue city price imageUrl status'
    );

    return res.status(201).json({
      success: true,
      message: 'Booking request submitted! You will receive an email once an administrator confirms it.',
      booking: populated,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('event', 'title category date time venue city price imageUrl status');

    return res.status(200).json({
      success: true,
      bookings,
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelMyBooking(req, res, next) {
  try {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
        status: 'pending',
      },
      {
        $set: {
          status: 'cancelled',
          cancelledAt: new Date(),
        },
      },
      { new: true }
    ).populate('event');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Only your pending booking requests can be cancelled.',
      });
    }

    if (booking.event) {
      await Event.updateOne(
        { _id: booking.event._id },
        { $inc: { availableSeats: booking.quantity } }
      );

      sendBookingStatusEmail({
        to: req.user.email,
        name: req.user.name,
        booking,
        event: booking.event,
        status: 'cancelled',
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: 'Booking request cancelled and seats released.',
      booking,
    });
  } catch (err) {
    return next(err);
  }
}

async function listAllBookings(req, res, next) {
  try {
    const { status = 'all', page = '1', limit = '20' } = req.query;
    const filter = {};
    if (['pending', 'confirmed', 'rejected', 'cancelled'].includes(String(status))) {
      filter.status = String(status);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('user', 'name email')
        .populate('event', 'title category date time venue city price'),
      Booking.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      bookings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function reviewBooking(req, res, next) {
  try {
    const { status, adminNote } = req.body;

    const update = {
      status,
      adminNote: adminNote || '',
      reviewedBy: req.user._id,
    };
    if (status === 'confirmed') {
      update.confirmedAt = new Date();
    }

    // Atomic state transition: only pending bookings may be reviewed
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, status: 'pending' },
      { $set: update },
      { new: true }
    )
      .populate('user', 'name email')
      .populate('event', 'title category date time venue city price');

    if (!booking) {
      return res.status(409).json({
        success: false,
        message: 'Booking not found or already reviewed.',
      });
    }

    if (status === 'rejected' && booking.event) {
      await Event.updateOne(
        { _id: booking.event._id },
        { $inc: { availableSeats: booking.quantity } }
      );
    }

    if (booking.user && booking.event) {
      sendBookingStatusEmail({
        to: booking.user.email,
        name: booking.user.name,
        booking,
        event: booking.event,
        status,
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: `Booking ${status} successfully.`,
      booking,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  requestBookingOtp,
  createBooking,
  getMyBookings,
  cancelMyBooking,
  listAllBookings,
  reviewBooking,
};
