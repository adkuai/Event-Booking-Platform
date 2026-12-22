const mongoose = require('mongoose');

const EVENT_CATEGORIES = [
  'Technology',
  'Design',
  'Music',
  'Business',
  'Workshop',
  'Wellness',
  'Culture',
  'Sports',
];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 15,
      maxlength: 2500,
    },
    category: {
      type: String,
      required: true,
      enum: EVENT_CATEGORIES,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    time: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1,
      max: 50000,
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    highlights: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'completed'],
      default: 'active',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

eventSchema.index({ title: 'text', description: 'text', venue: 'text', city: 'text' });

const Event = mongoose.model('Event', eventSchema);
Event.CATEGORIES = EVENT_CATEGORIES;

module.exports = Event;
