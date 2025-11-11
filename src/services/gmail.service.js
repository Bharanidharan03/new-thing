const { google } = require('googleapis');
const { setCredentials } = require('../config/google-auth');
const logger = require('../utils/logger');

class GmailService {
  constructor(tokens) {
    this.auth = setCredentials(tokens);
    this.gmail = google.gmail({ version: 'v1', auth: this.auth });
  }

  // Send email via Gmail API
  async sendEmail({ to, subject, htmlBody, textBody }) {
    try {
      const recipients = Array.isArray(to) ? to.join(', ') : to;
      
      const message = [
        `To: ${recipients}`,
        'Content-Type: text/html; charset=utf-8',
        'MIME-Version: 1.0',
        `Subject: ${subject}`,
        '',
        htmlBody || textBody
      ].join('\n');

      const encodedMessage = Buffer.from(message)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const response = await this.gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage
        }
      });

      logger.info('Email sent successfully', { messageId: response.data.id });
      return response.data;
    } catch (error) {
      logger.error('Gmail send error:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  // Get user profile
  async getUserProfile() {
    try {
      const response = await this.gmail.users.getProfile({
        userId: 'me'
      });
      return response.data;
    } catch (error) {
      logger.error('Get profile error:', error);
      throw new Error(`Failed to get user profile: ${error.message}`);
    }
  }

  // Get sent messages
  async getSentMessages(maxResults = 10) {
    try {
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        labelIds: ['SENT'],
        maxResults
      });
      return response.data.messages || [];
    } catch (error) {
      logger.error('Get sent messages error:', error);
      throw new Error(`Failed to get sent messages: ${error.message}`);
    }
  }
}

module.exports = GmailService;