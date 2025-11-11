const express = require('express');
const trackingController = require('../controllers/tracking.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

// Tracking pixel endpoint (no auth required)
router.get('/pixel/:trackingId', trackingController.trackPixel);

// Get tracking details (protected)
router.get('/:trackingId', authMiddleware, trackingController.getTrackingDetails);

module.exports = router;