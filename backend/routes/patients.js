const express = require('express');
const User = require('../models/User');
const MedicalHistory = require('../models/MedicalHistory');
const DietPlan = require('../models/DietPlan');
const Doctor = require('../models/Doctor');
const { auth, isPatient, isDoctor } = require('../middleware/auth');

const router = express.Router();

// Get patient profile
router.get('/profile', auth, isPatient, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    const medicalHistory = await MedicalHistory.findOne({ patientId: req.user._id });
    
    res.json({ 
      user, 
      medicalHistory 
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

// Update patient profile
router.put('/profile', auth, isPatient, async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true }
    ).select('-password');

    res.json({ 
      message: 'Profile updated successfully', 
      user 
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Error updating profile' });
  }
});

// Get medical history
router.get('/medical-history', auth, isPatient, async (req, res) => {
  try {
    const medicalHistory = await MedicalHistory.findOne({ patientId: req.user._id });
    
    if (!medicalHistory) {
      return res.status(404).json({ message: 'Medical history not found' });
    }

    res.json(medicalHistory);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching medical history' });
  }
});

// Helper function to transform data for medical history
const transformMedicalHistoryData = (data) => {
  const transformed = { ...data };

  // Transform allergies
  if (transformed.allergies) {
    if (typeof transformed.allergies === 'string') {
      // Split by comma and convert to object array
      transformed.allergies = transformed.allergies
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
        .map(name => ({ name, severity: 'mild' }));
    } else if (Array.isArray(transformed.allergies)) {
      // Ensure each item is an object
      transformed.allergies = transformed.allergies
        .map(item => {
          if (typeof item === 'string') {
            return { name: item.trim(), severity: 'mild' };
          }
          return item;
        })
        .filter(item => item.name && item.name.length > 0);
    }
  }

  // Transform chronic diseases
  if (transformed.chronicDiseases) {
    if (typeof transformed.chronicDiseases === 'string') {
      transformed.chronicDiseases = transformed.chronicDiseases
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
        .map(name => ({ name, status: 'active' }));
    } else if (Array.isArray(transformed.chronicDiseases)) {
      transformed.chronicDiseases = transformed.chronicDiseases
        .map(item => {
          if (typeof item === 'string') {
            return { name: item.trim(), status: 'active' };
          }
          return item;
        })
        .filter(item => item.name && item.name.length > 0);
    }
  }

  // Transform current medications
  if (transformed.currentMedications) {
    if (typeof transformed.currentMedications === 'string') {
      transformed.currentMedications = transformed.currentMedications
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
        .map(name => ({ name }));
    } else if (Array.isArray(transformed.currentMedications)) {
      transformed.currentMedications = transformed.currentMedications
        .map(item => {
          if (typeof item === 'string') {
            return { name: item.trim() };
          }
          return item;
        })
        .filter(item => item.name && item.name.length > 0);
    }
  }

  // Transform previous surgeries
  if (transformed.previousSurgeries) {
    if (typeof transformed.previousSurgeries === 'string') {
      transformed.previousSurgeries = transformed.previousSurgeries
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
        .map(name => ({ name }));
    } else if (Array.isArray(transformed.previousSurgeries)) {
      transformed.previousSurgeries = transformed.previousSurgeries
        .map(item => {
          if (typeof item === 'string') {
            return { name: item.trim() };
          }
          return item;
        })
        .filter(item => item.name && item.name.length > 0);
    }
  }

  // Transform immunizations
  if (transformed.immunizations) {
    if (typeof transformed.immunizations === 'string') {
      transformed.immunizations = transformed.immunizations
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
        .map(name => ({ name }));
    } else if (Array.isArray(transformed.immunizations)) {
      transformed.immunizations = transformed.immunizations
        .map(item => {
          if (typeof item === 'string') {
            return { name: item.trim() };
          }
          return item;
        })
        .filter(item => item.name && item.name.length > 0);
    }
  }

  return transformed;
};

// Update medical history - FIXED
router.put('/medical-history', auth, isPatient, async (req, res) => {
  try {
    // Transform the incoming data
    const updateData = transformMedicalHistoryData(req.body);
    updateData.updatedAt = Date.now();
    
    const medicalHistory = await MedicalHistory.findOneAndUpdate(
      { patientId: req.user._id },
      updateData,
      { new: true, upsert: true }
    );

    res.json({ 
      message: 'Medical history updated successfully', 
      medicalHistory 
    });
  } catch (error) {
    console.error('Error updating medical history:', error);
    res.status(500).json({ message: 'Error updating medical history' });
  }
});

// Get diet plan
router.get('/diet-plan', auth, isPatient, async (req, res) => {
  try {
    const dietPlan = await DietPlan.findOne({ 
      patientId: req.user._id,
      isActive: true
    })
      .populate({
        path: 'createdBy',
        populate: { path: 'userId', select: 'name' }
      })
      .sort({ createdAt: -1 });

    if (!dietPlan) {
      return res.status(404).json({ message: 'No active diet plan found' });
    }

    res.json(dietPlan);
  } catch (error) {
    console.error('Error fetching diet plan:', error);
    res.status(500).json({ message: 'Error fetching diet plan' });
  }
});

// Get all diet plans (history)
router.get('/diet-plans/all', auth, isPatient, async (req, res) => {
  try {
    const dietPlans = await DietPlan.find({ patientId: req.user._id })
      .populate({
        path: 'createdBy',
        populate: { path: 'userId', select: 'name' }
      })
      .sort({ createdAt: -1 });

    res.json(dietPlans);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching diet plans' });
  }
});

// Doctor: View patient profile
router.get('/:patientId/profile', auth, isDoctor, async (req, res) => {
  try {
    const patient = await User.findById(req.params.patientId).select('-password -profileLock');
    
    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const medicalHistory = await MedicalHistory.findOne({ patientId: req.params.patientId });

    res.json({ 
      patient, 
      medicalHistory 
    });
  } catch (error) {
    console.error('Error fetching patient profile:', error);
    res.status(500).json({ message: 'Error fetching patient profile' });
  }
});

// Doctor: Create diet plan for patient
router.post('/:patientId/diet-plan', auth, isDoctor, async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    // Verify patient exists
    const patient = await User.findById(req.params.patientId);
    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({ message: 'Patient not found' });
    }

    // Deactivate previous diet plans
    await DietPlan.updateMany(
      { patientId: req.params.patientId, isActive: true },
      { isActive: false }
    );

    const dietPlan = new DietPlan({
      patientId: req.params.patientId,
      ...req.body,
      createdBy: doctor._id,
      isActive: true
    });

    await dietPlan.save();

    const populatedPlan = await DietPlan.findById(dietPlan._id)
      .populate({
        path: 'createdBy',
        populate: { path: 'userId', select: 'name' }
      });

    res.status(201).json({ 
      message: 'Diet plan created successfully', 
      dietPlan: populatedPlan 
    });
  } catch (error) {
    console.error('Error creating diet plan:', error);
    res.status(500).json({ message: 'Error creating diet plan' });
  }
});

// Doctor: Update diet plan
router.put('/diet-plan/:planId', auth, isDoctor, async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    const dietPlan = await DietPlan.findById(req.params.planId);
    
    if (!dietPlan) {
      return res.status(404).json({ message: 'Diet plan not found' });
    }

    // Check if this doctor created the plan
    if (dietPlan.createdBy.toString() !== doctor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this diet plan' });
    }

    Object.assign(dietPlan, req.body);
    await dietPlan.save();

    const updatedPlan = await DietPlan.findById(dietPlan._id)
      .populate({
        path: 'createdBy',
        populate: { path: 'userId', select: 'name' }
      });

    res.json({ 
      message: 'Diet plan updated successfully', 
      dietPlan: updatedPlan 
    });
  } catch (error) {
    console.error('Error updating diet plan:', error);
    res.status(500).json({ message: 'Error updating diet plan' });
  }
});

module.exports = router;