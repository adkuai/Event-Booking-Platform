const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', adminController.getAnalytics);
router.get('/users', adminController.listUsers);

module.exports = router;
