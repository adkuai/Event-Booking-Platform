const { z } = require('zod');
const Event = require('../models/Event');

function isSafeHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  description: z.string().trim().min(15, 'Description must be at least 15 characters.').max(2500),
  category: z.enum(Event.CATEGORIES, { message: 'Select a valid category.' }),
  date: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Provide a valid event date.'),
  time: z.string().trim().min(3, 'Event time is required.').max(30),
  venue: z.string().trim().min(2, 'Venue is required.').max(140),
  city: z.string().trim().min(2, 'City is required.').max(80),
  price: z.coerce.number().finite().min(0, 'Price cannot be negative.').max(1000000),
  totalSeats: z.coerce.number().int().min(1, 'At least 1 seat is required.').max(50000),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine(isSafeHttpUrl, 'Image URL must start with https:// or http://'),
  highlights: z
    .array(z.string().trim().min(1).max(120))
    .max(8)
    .optional()
    .default([]),
  status: z.enum(['active', 'cancelled', 'completed']).optional().default('active'),
});

const updateEventSchema = createEventSchema.partial();

const objectIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier.'),
});

module.exports = {
  createEventSchema,
  updateEventSchema,
  objectIdParamSchema,
};
