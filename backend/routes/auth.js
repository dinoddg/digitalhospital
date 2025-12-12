const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const MedicalHistory = require('../models/MedicalHistory');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, specialization, qualification, consultationFee } = req.body;

    // Validation
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Create user
    const user = new User({ name, email, password, role });
    await user.save();

    // Create role-specific profiles
    if (role === 'doctor') {
      if (!specialization || !qualification) {
        return res.status(400).json({ message: 'Specialization and qualification required for doctors' });
      }
      
      const doctor = new Doctor({
        userId: user._id,
        specialization,
        qualification,
        consultationFee: consultationFee || 500,
        // Default availability (Monday to Friday, 9 AM to 5 PM)
        availability: [
          {
            day: 'Monday',
            slots: [
              { startTime: '09:00', endTime: '09:30' },
              { startTime: '10:00', endTime: '10:30' },
              { startTime: '11:00', endTime: '11:30' },
              { startTime: '14:00', endTime: '14:30' },
              { startTime: '15:00', endTime: '15:30' },
              { startTime: '16:00', endTime: '16:30' }
            ]
          }
        ]
      });
      await doctor.save();
    } else {
      // Create medical history for patient
      const medicalHistory = new MedicalHistory({ patientId: user._id });
      await medicalHistory.save();
    }

    // Generate token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ 
      message: 'User registered successfully',
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      }, 
      token 
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Error in registration', error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ 
      message: 'Login successful',
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      }, 
      token 
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Error in login', error: error.message });
  }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user data' });
  }
});

// Profile Lock Management
router.post('/profile-lock', auth, async (req, res) => {
  try {
    const { action, pin, lockDuration } = req.body;
    const user = req.user;

    if (action === 'set') {
      // Set or update lock settings
      if (!pin || pin.length < 4) {
        return res.status(400).json({ message: 'PIN must be at least 4 characters' });
      }
      
      user.profileLock.pin = await bcrypt.hash(pin, 10);
      user.profileLock.lockDuration = lockDuration || 30;
      await user.save();
      
      return res.json({ message: 'Lock settings updated successfully' });
    }

    if (action === 'lock') {
      // Lock profile
      user.profileLock.isLocked = true;
      user.profileLock.lastActivity = new Date();
      await user.save();
      
      return res.json({ message: 'Profile locked successfully' });
    }

    if (action === 'unlock') {
      // Unlock profile
      user.profileLock.isLocked = false;
      await user.save();

      return res.json({ message: 'Profile unlocked successfully' });
    }

    res.status(400).json({ message: 'Invalid action' });
  } catch (error) {
    console.error('Profile lock error:', error);
    res.status(500).json({ message: 'Error managing profile lock' });
  }
});

// Change Password
router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Please provide both current and new password' });
    }

    const user = await User.findById(req.user._id);
    const isMatch = await user.comparePassword(currentPassword);
    
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error changing password' });
  }
});

module.exports = router;