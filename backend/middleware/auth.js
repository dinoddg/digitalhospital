const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Main authentication middleware
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Check profile lock
    if (user.profileLock.isLocked) {
      const lockTime = new Date(user.profileLock.lastActivity);
      const currentTime = new Date();
      const diffMinutes = (currentTime - lockTime) / (1000 * 60);

      if (diffMinutes < user.profileLock.lockDuration) {
        return res.status(423).json({ 
          message: 'Profile is locked. Please unlock to continue.', 
          remainingTime: Math.ceil(user.profileLock.lockDuration - diffMinutes),
          isLocked: true
        });
      } else {
        // Auto-unlock after duration expires
        user.profileLock.isLocked = false;
        await user.save();
      }
    }

    // Update last activity
    user.profileLock.lastActivity = new Date();
    await user.save();

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    res.status(500).json({ message: 'Server error in authentication' });
  }
};

// Patient role middleware
const isPatient = (req, res, next) => {
  if (req.user.role !== 'patient') {
    return res.status(403).json({ message: 'Access denied. Patient role required.' });
  }
  next();
};

// Doctor role middleware
const isDoctor = (req, res, next) => {
  if (req.user.role !== 'doctor') {
    return res.status(403).json({ message: 'Access denied. Doctor role required.' });
  }
  next();
};

module.exports = { auth, isPatient, isDoctor };