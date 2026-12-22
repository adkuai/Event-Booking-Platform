const bcrypt = require('bcryptjs');
const connectDatabase = require('../config/db');
const User = require('../models/User');
const Event = require('../models/Event');

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(0, 0, 0, 0);
  return date;
}

const SAMPLE_EVENTS = [
  {
    title: 'Cloud Architecture Summit 2027',
    description:
      'A full-day engineering conference exploring distributed systems, resilient API design, zero-trust security, and modern full-stack scalability with live architectural walkthroughs and Q&A panels.',
    category: 'Technology',
    date: daysFromNow(14),
    time: '09:30 AM',
    venue: 'Horizon Convention Hall',
    city: 'Bengaluru',
    price: 2499,
    totalSeats: 180,
    highlights: [
      'Keynotes on scalable web architecture',
      'Hands-on API security clinic',
      'Networking lounge and refreshments',
    ],
  },
  {
    title: 'Minimalist Product Design Studio',
    description:
      'An interactive studio workshop covering editorial typography, crisp light-surface interfaces, design systems, and practical usability testing for digital products.',
    category: 'Design',
    date: daysFromNow(21),
    time: '10:30 AM',
    venue: 'Canvas Atrium, Indiranagar',
    city: 'Bengaluru',
    price: 1499,
    totalSeats: 60,
    highlights: [
      'Design system component lab',
      'Accessibility & contrast review',
      'Portfolio critique session',
    ],
  },
  {
    title: 'Evening Acoustic & Jazz Sessions',
    description:
      'An intimate live showcase featuring contemporary acoustic ensembles, warm instrumental arrangements, and an open courtyard ambience under evening lights.',
    category: 'Music',
    date: daysFromNow(28),
    time: '06:30 PM',
    venue: 'Courtyard Amphitheatre',
    city: 'Mumbai',
    price: 999,
    totalSeats: 240,
    highlights: [
      'Three live ensemble performances',
      'Curated open-air seating',
      'Complimentary welcome beverage',
    ],
  },
  {
    title: 'Founder Strategy & Growth Forum',
    description:
      'Connect with operators and product leaders for focused roundtables on unit economics, customer retention, sustainable growth, and team building.',
    category: 'Business',
    date: daysFromNow(35),
    time: '10:00 AM',
    venue: 'Meridian Business Centre',
    city: 'Hyderabad',
    price: 1899,
    totalSeats: 120,
    highlights: [
      'Executive keynote fireside chats',
      'Small-group strategy roundtables',
      'Lunch and partner showcase',
    ],
  },
  {
    title: 'Full-Stack Security Bootcamp',
    description:
      'Practical engineering workshop demonstrating authentication hardening, token lifecycle design, input validation, rate limiting, and defensive database patterns.',
    category: 'Workshop',
    date: daysFromNow(42),
    time: '11:00 AM',
    venue: 'Innovation Hub Lab 4',
    city: 'Pune',
    price: 1299,
    totalSeats: 80,
    highlights: [
      'Live threat-modeling exercises',
      'Secure REST API checklist',
      'Completion certificate included',
    ],
  },
  {
    title: 'Morning Mindfulness & Breathwork Retreat',
    description:
      'A calm half-day wellness gathering blending guided breathwork, gentle mobility sessions, and reflective journaling inside a sunlit botanical pavilion.',
    category: 'Wellness',
    date: daysFromNow(18),
    time: '07:00 AM',
    venue: 'Greenhouse Pavilion',
    city: 'New Delhi',
    price: 799,
    totalSeats: 75,
    highlights: [
      'Guided breathwork sequence',
      'Herbal tea tasting bar',
      'Calm garden meditation walk',
    ],
  },
];

async function seedData() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@example.com').toLowerCase().trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME || 'Platform Administrator';

  if (!adminPassword || adminPassword.length < 8) {
    throw new Error(
      'SEED_ADMIN_PASSWORD (at least 8 characters) must be set in backend/.env before seeding.'
    );
  }

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: 'admin',
      isVerified: true,
    });
    console.log(`[Event Booking Platform] Created admin account: ${adminEmail}`);
  } else {
    console.log(`[Event Booking Platform] Admin account already exists: ${adminEmail}`);
  }

  const userEmail = (process.env.SEED_USER_EMAIL || '').toLowerCase().trim();
  const userPassword = process.env.SEED_USER_PASSWORD;
  if (userEmail && userPassword && userPassword.length >= 8) {
    const existingUser = await User.findOne({ email: userEmail });
    if (!existingUser) {
      await User.create({
        name: process.env.SEED_USER_NAME || 'Sample Member',
        email: userEmail,
        passwordHash: await bcrypt.hash(userPassword, 12),
        role: 'user',
        isVerified: true,
      });
      console.log(`[Event Booking Platform] Created sample member account: ${userEmail}`);
    }
  }

  const existingEventCount = await Event.countDocuments();
  if (existingEventCount === 0) {
    const docs = SAMPLE_EVENTS.map((ev) => ({
      ...ev,
      availableSeats: ev.totalSeats,
      status: 'active',
      createdBy: admin._id,
    }));
    await Event.insertMany(docs);
    console.log(`[Event Booking Platform] Seeded ${docs.length} sample events.`);
  } else {
    console.log(
      `[Event Booking Platform] Events collection already has ${existingEventCount} record(s); skipping sample events.`
    );
  }
}

async function runCliSeed() {
  await connectDatabase();
  await seedData();
  await connectDatabase.disconnectDatabase();
  console.log('[Event Booking Platform] Seed completed safely.');
}

if (require.main === module) {
  runCliSeed().catch((err) => {
    console.error('[Event Booking Platform] Seed error:', err.message);
    process.exit(1);
  });
}

module.exports = { seedData };
