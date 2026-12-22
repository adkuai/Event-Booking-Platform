const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');

async function getAnalytics(_req, res, next) {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      statusStats,
      eventCount,
      activeEventCount,
      userCount,
      monthlyTrendRaw,
      categoryRevenueRaw,
      recentBookings,
    ] = await Promise.all([
      Booking.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            tickets: { $sum: '$quantity' },
            amount: { $sum: '$totalAmount' },
          },
        },
      ]),
      Event.countDocuments(),
      Event.countDocuments({ status: 'active' }),
      User.countDocuments({ role: 'user' }),
      Booking.aggregate([
        {
          $match: {
            createdAt: { $gte: sixMonthsAgo },
            status: { $in: ['confirmed', 'pending'] },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$totalAmount', 0] },
            },
            bookings: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Booking.aggregate([
        { $match: { status: 'confirmed' } },
        {
          $lookup: {
            from: 'events',
            localField: 'event',
            foreignField: '_id',
            as: 'eventDoc',
          },
        },
        { $unwind: '$eventDoc' },
        {
          $group: {
            _id: '$eventDoc.category',
            revenue: { $sum: '$totalAmount' },
            tickets: { $sum: '$quantity' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      Booking.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('user', 'name email')
        .populate('event', 'title category'),
    ]);

    const byStatus = {
      pending: { count: 0, tickets: 0, amount: 0 },
      confirmed: { count: 0, tickets: 0, amount: 0 },
      rejected: { count: 0, tickets: 0, amount: 0 },
      cancelled: { count: 0, tickets: 0, amount: 0 },
    };

    for (const row of statusStats) {
      if (byStatus[row._id]) {
        byStatus[row._id] = {
          count: row.count,
          tickets: row.tickets,
          amount: row.amount,
        };
      }
    }

    const totalBookings =
      byStatus.pending.count +
      byStatus.confirmed.count +
      byStatus.rejected.count +
      byStatus.cancelled.count;

    // Build contiguous 6-month series
    const monthlyTrend = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const found = monthlyTrendRaw.find((r) => r._id.year === y && r._id.month === m);
      monthlyTrend.push({
        label: `${monthNames[m - 1]} ${String(y).slice(-2)}`,
        revenue: found ? found.revenue : 0,
        bookings: found ? found.bookings : 0,
      });
    }

    const categoryBreakdown = categoryRevenueRaw.map((item) => ({
      category: item._id,
      revenue: item.revenue,
      tickets: item.tickets,
    }));

    return res.status(200).json({
      success: true,
      summary: {
        totalRevenue: byStatus.confirmed.amount,
        pendingRevenue: byStatus.pending.amount,
        confirmedBookings: byStatus.confirmed.count,
        pendingRequests: byStatus.pending.count,
        rejectedBookings: byStatus.rejected.count,
        cancelledBookings: byStatus.cancelled.count,
        totalBookings,
        totalTicketsSold: byStatus.confirmed.tickets,
        totalEvents: eventCount,
        activeEvents: activeEventCount,
        totalUsers: userCount,
      },
      monthlyTrend,
      categoryBreakdown,
      recentBookings,
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(_req, res, next) {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .select('name email role isVerified isActive lastLoginAt createdAt');

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAnalytics,
  listUsers,
};
