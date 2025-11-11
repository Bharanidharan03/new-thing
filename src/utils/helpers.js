const { v4: uuidv4 } = require('uuid');

// Generate unique tracking ID
const generateTrackingId = () => {
  return uuidv4();
};

// Generate tracking pixel HTML
const generateTrackingPixel = (trackingId) => {
  const pixelUrl = `${process.env.TRACKING_PIXEL_URL}/${trackingId}`;
  return `<img src="${pixelUrl}" width="1" height="1" style="display:none;" alt="" />`;
};

// Embed tracking pixel in HTML email
const embedTrackingPixel = (htmlContent, trackingId) => {
  const trackingPixel = generateTrackingPixel(trackingId);
  // Insert before closing body tag
  if (htmlContent.includes('</body>')) {
    return htmlContent.replace('</body>', `${trackingPixel}</body>`);
  }
  // If no body tag, append at the end
  return htmlContent + trackingPixel;
};

// Format date for display
const formatDate = (date) => {
  return new Date(date).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Validate email format
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Parse recipient list
const parseRecipients = (recipients) => {
  if (Array.isArray(recipients)) {
    return recipients.filter(email => isValidEmail(email));
  }
  if (typeof recipients === 'string') {
    return recipients
      .split(/[,;\s]+/)
      .map(email => email.trim())
      .filter(email => isValidEmail(email));
  }
  return [];
};

module.exports = {
  generateTrackingId,
  generateTrackingPixel,
  embedTrackingPixel,
  formatDate,
  isValidEmail,
  parseRecipients
};