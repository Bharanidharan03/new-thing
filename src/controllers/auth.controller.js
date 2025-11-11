const jwt = require('jsonwebtoken');
const { google } = require('googleapis');
const { db } = require('../config/firebase');
const { getAuthUrl, getTokensFromCode } = require('../config/google-auth');
const logger = require('../utils/logger');

class AuthController {
  // Get Google OAuth URL
  getAuthUrl(req, res) {
    try {
      const authUrl = getAuthUrl();
      res.json({
        success: true,
        authUrl
      });
    } catch (error) {
      logger.error('Get auth URL error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate auth URL'
      });
    }
  }

  // Handle Google OAuth callback
  async handleCallback(req, res) {
    try {
      const { code } = req.query;

      if (!code) {
        return res.status(400).json({
          success: false,
          message: 'Authorization code is required'
        });
      }

      // Exchange code for tokens
      const tokens = await getTokensFromCode(code);

      // Get user info from Google using the tokens
      const { oauth2Client } = require('../config/google-auth');
      oauth2Client.setCredentials(tokens);
      
      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const userInfoResponse = await oauth2.userinfo.get();
      const userInfo = userInfoResponse.data;

      // Check if user exists
      const userRef = db.collection('users').doc(userInfo.id);
      const userDoc = await userRef.get();

      let userData;
      if (!userDoc.exists) {
        // Create new user
        userData = {
          googleId: userInfo.id,
          email: userInfo.email,
          name: userInfo.name,
          picture: userInfo.picture,
          role: 'user', // Default role, change first user to 'gm' manually in Firestore
          createdAt: new Date().toISOString(),
          tokens: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expiry_date: tokens.expiry_date
          }
        };
        await userRef.set(userData);
      } else {
        // Update existing user tokens
        userData = userDoc.data();
        await userRef.update({
          tokens: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || userData.tokens.refresh_token,
            expiry_date: tokens.expiry_date
          },
          lastLogin: new Date().toISOString()
        });
      }

      // Generate JWT
      const jwtToken = jwt.sign(
        {
          userId: userInfo.id,
          email: userInfo.email,
          role: userData.role
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      // Redirect to frontend with token
      const redirectUrl = `${process.env.FRONTEND_URL}/auth/callback?token=${jwtToken}`;
      res.redirect(redirectUrl);
    } catch (error) {
      logger.error('OAuth callback error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/auth/error`);
    }
  }

  // Get current user
  async getCurrentUser(req, res) {
    try {
      const user = req.user;
      res.json({
        success: true,
        user: {
          userId: user.userId,
          email: user.email,
          name: user.name,
          picture: user.picture,
          role: user.role
        }
      });
    } catch (error) {
      logger.error('Get current user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user data'
      });
    }
  }

  // Logout
  async logout(req, res) {
    try {
      // In a more complex setup, you might want to blacklist the token
      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      logger.error('Logout error:', error);
      res.status(500).json({
        success: false,
        message: 'Logout failed'
      });
    }
  }
}

module.exports = new AuthController();