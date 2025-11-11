const trackingService = require('../services/tracking.service');
const logger = require('../utils/logger');

class TrackingController {
  // Handle tracking pixel request
  async trackPixel(req, res) {
    try {
      const { trackingId } = req.params;

      // Get metadata from request
      const metadata = {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip || req.connection.remoteAddress
      };

      // Record the open event
      await trackingService.recordOpen(trackingId, metadata);

      // Return 1x1 transparent GIF
      const transparentGif = Buffer.from(
        'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        'base64'
      );

      res.writeHead(200, {
        'Content-Type': 'image/gif',
        'Content-Length': transparentGif.length,
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      res.end(transparentGif);
    } catch (error) {
      logger.error('Track pixel error:', error);
      
      // Still return transparent GIF even on error
      const transparentGif = Buffer.from(
        'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        'base64'
      );
      
      res.writeHead(200, {
        'Content-Type': 'image/gif',
        'Content-Length': transparentGif.length
      });
      
      res.end(transparentGif);
    }
  }

  // Get tracking details (for debugging/admin)
  async getTrackingDetails(req, res) {
    try {
      const { trackingId } = req.params;

      const tracking = await trackingService.getTrackingDetails(trackingId);

      if (!tracking) {
        return res.status(404).json({
          success: false,
          message: 'Tracking ID not found'
        });
      }

      res.json({
        success: true,
        tracking
      });
    } catch (error) {
      logger.error('Get tracking details error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch tracking details'
      });
    }
  }
}

module.exports = new TrackingController();