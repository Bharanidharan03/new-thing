const jwt = require('jsonwebtoken');
const { db } = require('../config/firebase');

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from Firestore
    const userDoc = await db.collection('users').doc(decoded.userId).get();

    if (!userDoc.exists) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    // Attach user to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      ...userDoc.data()
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

// Middleware to check if user is GM
const isGM = async (req, res, next) => {
  try {
    if (req.user.role !== 'gm') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. GM role required.'
      });
    }
    next();
  } catch (error) {
    console.error('GM check error:', error);
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
};

module.exports = { authMiddleware, isGM };