const express = require('express');
const emailController = require('../controllers/email.controller');
const { authMiddleware, isGM } = require('../middleware/auth.middleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Send tracked email (GM only)
router.post('/send', isGM, emailController.sendEmail);

// Get all emails (GM only)
router.get('/', isGM, emailController.getEmails);

// Get email statistics (GM only)
router.get('/stats', isGM, emailController.getStats);

// Get specific email details (GM only)
router.get('/:emailId', isGM, emailController.getEmailDetails);

module.exports = router;