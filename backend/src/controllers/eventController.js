const Event = require('../models/Event');
const Booking = require('../models/Booking');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listEvents(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      city = '',
      sort = 'date_asc',
      status = 'active',
      page = '1',
      limit = '12',
    } = req.query;

    const filter = {};
    if (req.user?.role === 'admin' && status === 'all') {
      // Admin may inspect all statuses
    } else if (status === 'active' || status === 'completed' || status === 'cancelled') {
      filter.status = status;
    } else {
      filter.status = 'active';
    }

    if (category && Event.CATEGORIES.includes(String(category))) {
      filter.category = String(category);
    }

    if (city && String(city).trim()) {
      filter.city = new RegExp(`^${escapeRegex(String(city).trim())}$`, 'i');
    }

    if (search && String(search).trim()) {
      const pattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { title: pattern },
        { description: pattern },
        { venue: pattern },
        { city: pattern },
        { category: pattern },
      ];
    }

    const sortMap = {
      date_asc: { date: 1 },
      date_desc: { date: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      newest: { createdAt: -1 },
    };
    const sortQuery = sortMap[sort] || sortMap.date_asc;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [events, total, cities] = await Promise.all([
      Event.find(filter)
        .sort(sortQuery)
        .skip(skip)
        .limit(limitNum)
        .select('-__v'),
      Event.countDocuments(filter),
      Event.distinct('city', { status: 'active' }),
    ]);

    return res.status(200).json({
      success: true,
      events,
      categories: Event.CATEGORIES,
      cities: cities.sort(),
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

async function getEventById(req, res, next) {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'name');
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (err) {
    return next(err);
  }
}

async function createEvent(req, res, next) {
  try {
    const data = req.body;
    const event = await Event.create({
      title: data.title,
      description: data.description,
      category: data.category,
      date: new Date(data.date),
      time: data.time,
      venue: data.venue,
      city: data.city,
      price: data.price,
      totalSeats: data.totalSeats,
      availableSeats: data.totalSeats,
      imageUrl: data.imageUrl || '',
      highlights: data.highlights || [],
      status: data.status || 'active',
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const data = req.body;
    if (data.totalSeats !== undefined) {
      const reservedSeats = event.totalSeats - event.availableSeats;
      if (data.totalSeats < reservedSeats) {
        return res.status(400).json({
          success: false,
          message: `Total seats cannot be less than ${reservedSeats} already reserved seat(s).`,
        });
      }
      event.availableSeats = data.totalSeats - reservedSeats;
      event.totalSeats = data.totalSeats;
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'time',
      'venue',
      'city',
      'price',
      'imageUrl',
      'highlights',
      'status',
    ];
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        event[field] = data[field];
      }
    }
    if (data.date !== undefined) {
      event.date = new Date(data.date);
    }

    await event.save();

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const activeBookings = await Booking.countDocuments({
      event: event._id,
      status: { $in: ['pending', 'confirmed'] },
    });

    if (activeBookings > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete this event while ${activeBookings} active booking(s) exist. Cancel or reject bookings first, or mark the event cancelled.`,
      });
    }

    await Event.deleteOne({ _id: event._id });

    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};
