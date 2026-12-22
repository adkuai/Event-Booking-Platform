const express = require('express');
const env = require('../config/env');
const User = require('../models/User');
const { verifyAccessToken } = require('../utils/jwt');
const eventController = require('../controllers/eventController');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const {
  createEventSchema,
  updateEventSchema,
  objectIdParamSchema,
} = require('../validators/eventSchemas');

const router = express.Router();

async function optionalAuth(req, _res, next) {
  try {
    const token =
      (req.cookies && req.cookies[env.cookieName]) ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7).trim()
        : null);
    if (!token) return next();
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (user && user.isActive) req.user = user;
  } catch {
    // Ignore invalid optional tokens on public routes
  }
  return next();
}

router.get('/', optionalAuth, eventController.listEvents);
router.get('/:id', validate(objectIdParamSchema, 'params'), eventController.getEventById);

router.post(
  '/',
  protect,
  authorize('admin'),
  validate(createEventSchema),
  eventController.createEvent
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  validate(objectIdParamSchema, 'params'),
  validate(updateEventSchema),
  eventController.updateEvent
);

router.delete(
  '/:id',
  protect,
  authorize('admin'),
  validate(objectIdParamSchema, 'params'),
  eventController.deleteEvent
);

module.exports = router;
