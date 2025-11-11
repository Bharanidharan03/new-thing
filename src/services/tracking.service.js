const { db } = require('../config/firebase');
const logger = require('../utils/logger');

class TrackingService {
  // Record email open event
  async recordOpen(trackingId, metadata = {}) {
    try {
      const trackingRef = db.collection('tracking').doc(trackingId);
      const trackingDoc = await trackingRef.get();

      if (!trackingDoc.exists) {
        logger.warn('Tracking ID not found', { trackingId });
        return { success: false, message: 'Tracking ID not found' };
      }

      const trackingData = trackingDoc.data();
      const now = new Date().toISOString();

      // Update tracking document
      const updateData = {
        opened: true,
        openCount: (trackingData.openCount || 0) + 1,
        lastOpenedAt: now,
        userAgent: metadata.userAgent || null,
        ipAddress: metadata.ipAddress || null
      };

      if (!trackingData.firstOpenedAt) {
        updateData.firstOpenedAt = now;
      }

      await trackingRef.update(updateData);

      // Update email document
      if (trackingData.emailId) {
        await this.updateEmailTracking(trackingData.emailId, trackingData.recipientEmail);
      }

      logger.info('Email open recorded', { trackingId, recipient: trackingData.recipientEmail });

      return { success: true };
    } catch (error) {
      logger.error('Record open error:', error);
      throw error;
    }
  }

  // Update email tracking stats
  async updateEmailTracking(emailId, recipientEmail) {
    try {
      const emailRef = db.collection('emails').doc(emailId);
      const emailDoc = await emailRef.get();

      if (!emailDoc.exists) {
        return;
      }

      const emailData = emailDoc.data();
      const recipientTracking = emailData.recipientTracking || {};

      // Check if this is first open for this recipient
      if (recipientTracking[recipientEmail] && !recipientTracking[recipientEmail].opened) {
        recipientTracking[recipientEmail].opened = true;
        recipientTracking[recipientEmail].openedAt = new Date().toISOString();
        recipientTracking[recipientEmail].openCount = (recipientTracking[recipientEmail].openCount || 0) + 1;
        
        if (!recipientTracking[recipientEmail].firstOpenedAt) {
          recipientTracking[recipientEmail].firstOpenedAt = new Date().toISOString();
        }
        recipientTracking[recipientEmail].lastOpenedAt = new Date().toISOString();

        // Calculate opened and unopened counts
        let openedCount = 0;
        Object.values(recipientTracking).forEach(recipient => {
          if (recipient.opened) openedCount++;
        });

        const unopenedCount = emailData.totalRecipients - openedCount;

        await emailRef.update({
          recipientTracking,
          openedCount,
          unopenedCount,
          lastActivity: new Date().toISOString()
        });
      } else if (recipientTracking[recipientEmail]) {
        // Just increment open count
        recipientTracking[recipientEmail].openCount = (recipientTracking[recipientEmail].openCount || 0) + 1;
        recipientTracking[recipientEmail].lastOpenedAt = new Date().toISOString();

        await emailRef.update({
          recipientTracking,
          lastActivity: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Update email tracking error:', error);
    }
  }

  // Get tracking details
  async getTrackingDetails(trackingId) {
    try {
      const trackingDoc = await db.collection('tracking').doc(trackingId).get();

      if (!trackingDoc.exists) {
        return null;
      }

      return {
        id: trackingDoc.id,
        ...trackingDoc.data()
      };
    } catch (error) {
      logger.error('Get tracking details error:', error);
      throw error;
    }
  }
}

module.exports = new TrackingService();