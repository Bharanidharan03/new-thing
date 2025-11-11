const express = require('express');
const authController = require('../controllers/auth.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

// Get Google OAuth URL
router.get('/google', authController.getAuthUrl);

// Google OAuth callback
router.get('/google/callback', authController.handleCallback);

// Get current user (protected)
router.get('/me', authMiddleware, authController.getCurrentUser);

// Logout (protected)
router.post('/logout', authMiddleware, authController.logout);

module.exports = router;