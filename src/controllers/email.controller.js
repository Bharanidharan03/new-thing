const emailService = require('../services/email.service');
const { db } = require('../config/firebase');
const logger = require('../utils/logger');

class EmailController {
  // Send tracked email
  async sendEmail(req, res) {
    try {
      const { to, subject, body, html } = req.body;
      const userId = req.user.userId;

      // Validate input
      if (!to || !subject || (!body && !html)) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: to, subject, and body/html'
        });
      }

      // Get user tokens from Firestore
      const userDoc = await db.collection('users').doc(userId).get();
      if (!userDoc.exists) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const userData = userDoc.data();
      const userTokens = userData.tokens;

      // Send tracked email
      const result = await emailService.sendTrackedEmail(userId, userTokens, {
        to,
        subject,
        body,
        html
      });

      res.json(result);
    } catch (error) {
      logger.error('Send email error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to send email'
      });
    }
  }

  // Get all emails
  async getEmails(req, res) {
    try {
      const userId = req.user.userId;
      const limit = parseInt(req.query.limit) || 50;

      const emails = await emailService.getUserEmails(userId, limit);

      res.json({
        success: true,
        emails
      });
    } catch (error) {
      logger.error('Get emails error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch emails'
      });
    }
  }

  // Get email details
  async getEmailDetails(req, res) {
    try {
      const { emailId } = req.params;
      const userId = req.user.userId;

      const email = await emailService.getEmailDetails(emailId, userId);

      res.json({
        success: true,
        email
      });
    } catch (error) {
      logger.error('Get email details error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch email details'
      });
    }
  }

  // Get email statistics
  async getStats(req, res) {
    try {
      const userId = req.user.userId;

      const stats = await emailService.getEmailStats(userId);

      res.json({
        success: true,
        stats
      });
    } catch (error) {
      logger.error('Get stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch statistics'
      });
    }
  }
}

module.exports = new EmailController();