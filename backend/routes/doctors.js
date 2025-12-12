const express = require('express');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { auth, isDoctor } = require('../middleware/auth');

const router = express.Router();

// Get all doctors (public route for patients to browse)
router.get('/', auth, async (req, res) => {
  try {
    const { specialization, search } = req.query;
    
    let query = {};
    
    if (specialization) {
      query.specialization = specialization;
    }

    const doctors = await Doctor.find(query)
      .populate('userId', 'name email phone')
      .sort({ rating: -1 });

    // Filter by search term if provided
    let filteredDoctors = doctors;
    if (search) {
      filteredDoctors = doctors.filter(doc => 
        doc.userId.name.toLowerCase().includes(search.toLowerCase()) ||
        doc.specialization.toLowerCase().includes(search.toLowerCase())
      );
    }

    res.json(filteredDoctors);
  } catch (error) {
    console.error('Error fetching doctors:', error);
    res.status(500).json({ message: 'Error fetching doctors' });
  }
});

// Get doctor by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('userId', 'name email phone address');
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    res.json(doctor);
  } catch (error) {
    console.error('Error fetching doctor:', error);
    res.status(500).json({ message: 'Error fetching doctor details' });
  }
});

// Get current doctor's profile
router.get('/profile/me', auth, isDoctor, async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id })
      .populate('userId', 'name email phone address');
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }
    
    res.json(doctor);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

// Update doctor profile
router.put('/profile', auth, isDoctor, async (req, res) => {
  try {
    const { 
      specialization, 
      qualification, 
      experience, 
      consultationFee, 
      about,
      hospital
    } = req.body;

    const doctor = await Doctor.findOne({ userId: req.user._id });
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    if (specialization) doctor.specialization = specialization;
    if (qualification) doctor.qualification = qualification;
    if (experience !== undefined) doctor.experience = experience;
    if (consultationFee !== undefined) doctor.consultationFee = consultationFee;
    if (about) doctor.about = about;
    if (hospital) doctor.hospital = hospital;

    await doctor.save();
    
    const updatedDoctor = await Doctor.findById(doctor._id)
      .populate('userId', 'name email phone');
    
    res.json({ 
      message: 'Profile updated successfully', 
      doctor: updatedDoctor 
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Error updating profile' });
  }
});

// Update doctor availability
router.put('/availability', auth, isDoctor, async (req, res) => {
  try {
    const { availability } = req.body;

    if (!availability || !Array.isArray(availability)) {
      return res.status(400).json({ message: 'Invalid availability data' });
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    doctor.availability = availability;
    await doctor.save();

    res.json({ 
      message: 'Availability updated successfully', 
      availability: doctor.availability 
    });
  } catch (error) {
    console.error('Error updating availability:', error);
    res.status(500).json({ message: 'Error updating availability' });
  }
});

// Get available slots for a specific doctor and date
router.get('/:id/slots', auth, async (req, res) => {
  try {
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({ message: 'Date is required' });
    }

    const doctor = await Doctor.findById(req.params.id);
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const requestedDate = new Date(date);
    const dayName = requestedDate.toLocaleDateString('en-US', { weekday: 'long' });

    const dayAvailability = doctor.availability.find(a => a.day === dayName);
    
    if (!dayAvailability) {
      return res.json({ 
        message: 'No availability for this day', 
        slots: [] 
      });
    }

    // Filter out booked slots
    const availableSlots = dayAvailability.slots.filter(slot => !slot.isBooked);

    res.json({ 
      day: dayName, 
      slots: availableSlots 
    });
  } catch (error) {
    console.error('Error fetching slots:', error);
    res.status(500).json({ message: 'Error fetching available slots' });
  }
});

// Get list of specializations
router.get('/meta/specializations', auth, async (req, res) => {
  try {
    const specializations = await Doctor.distinct('specialization');
    res.json(specializations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching specializations' });
  }
});

module.exports = router;