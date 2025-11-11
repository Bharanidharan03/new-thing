const { db } = require('../config/firebase');
const GmailService = require('./gmail.service');
const { 
  generateTrackingId, 
  embedTrackingPixel, 
  parseRecipients 
} = require('../utils/helpers');
const logger = require('../utils/logger');

class EmailService {
  // Send tracked email
  async sendTrackedEmail(userId, userTokens, emailData) {
    try {
      const { to, subject, body, html } = emailData;
      
      // Parse recipients
      const recipients = parseRecipients(to);
      if (recipients.length === 0) {
        throw new Error('No valid recipients provided');
      }

      // Create email document
      const emailRef = db.collection('emails').doc();
      const emailId = emailRef.id;

      // Prepare tracking data for each recipient
      const recipientTracking = {};
      let trackedHtml = html || `<html><body>${body}</body></html>`;

      for (const recipient of recipients) {
        const trackingId = generateTrackingId();
        recipientTracking[recipient] = {
          trackingId,
          email: recipient,
          opened: false,
          openedAt: null,
          openCount: 0,
          firstOpenedAt: null,
          lastOpenedAt: null
        };

        // Embed tracking pixel for this recipient
        trackedHtml = embedTrackingPixel(trackedHtml, trackingId);

        // Create tracking document
        await db.collection('tracking').doc(trackingId).set({
          emailId,
          recipientEmail: recipient,
          userId,
          opened: false,
          openCount: 0,
          createdAt: new Date().toISOString()
        });
      }

      // Send email via Gmail
      const gmailService = new GmailService(userTokens);
      const sentMessage = await gmailService.sendEmail({
        to: recipients,
        subject,
        htmlBody: trackedHtml,
        textBody: body
      });

      // Save email data
      await emailRef.set({
        userId,
        subject,
        body,
        recipients,
        recipientTracking,
        messageId: sentMessage.id,
        sentAt: new Date().toISOString(),
        totalRecipients: recipients.length,
        openedCount: 0,
        unopenedCount: recipients.length
      });

      logger.info('Tracked email sent', { emailId, recipients: recipients.length });

      return {
        success: true,
        emailId,
        messageId: sentMessage.id,
        recipients
      };
    } catch (error) {
      logger.error('Send tracked email error:', error);
      throw error;
    }
  }

  // Get all emails for a user
  async getUserEmails(userId, limit = 50) {
    try {
      const snapshot = await db.collection('emails')
        .where('userId', '==', userId)
        .orderBy('sentAt', 'desc')
        .limit(limit)
        .get();

      const emails = [];
      snapshot.forEach(doc => {
        emails.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return emails;
    } catch (error) {
      logger.error('Get user emails error:', error);
      throw error;
    }
  }

  // Get email details
  async getEmailDetails(emailId, userId) {
    try {
      const emailDoc = await db.collection('emails').doc(emailId).get();

      if (!emailDoc.exists) {
        throw new Error('Email not found');
      }

      const emailData = emailDoc.data();

      // Verify ownership
      if (emailData.userId !== userId) {
        throw new Error('Unauthorized access');
      }

      return {
        id: emailDoc.id,
        ...emailData
      };
    } catch (error) {
      logger.error('Get email details error:', error);
      throw error;
    }
  }

  // Get email statistics
  async getEmailStats(userId) {
    try {
      const snapshot = await db.collection('emails')
        .where('userId', '==', userId)
        .get();

      let totalEmails = 0;
      let totalRecipients = 0;
      let totalOpened = 0;
      let totalUnopened = 0;

      snapshot.forEach(doc => {
        const data = doc.data();
        totalEmails++;
        totalRecipients += data.totalRecipients || 0;
        totalOpened += data.openedCount || 0;
        totalUnopened += data.unopenedCount || 0;
      });

      const openRate = totalRecipients > 0 
        ? ((totalOpened / totalRecipients) * 100).toFixed(2) 
        : 0;

      return {
        totalEmails,
        totalRecipients,
        totalOpened,
        totalUnopened,
        openRate: parseFloat(openRate)
      };
    } catch (error) {
      logger.error('Get email stats error:', error);
      throw error;
    }
  }
}

module.exports = new EmailService();