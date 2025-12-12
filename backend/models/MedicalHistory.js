const mongoose = require('mongoose');

const medicalHistorySchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    unique: true
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  allergies: [{
    name: String,
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe']
    }
  }],
  chronicDiseases: [{
    name: String,
    diagnosedDate: Date,
    status: {
      type: String,
      enum: ['active', 'controlled', 'resolved']
    }
  }],
  previousSurgeries: [{
    name: String,
    date: Date,
    hospital: String,
    notes: String
  }],
  currentMedications: [{
    name: String,
    dosage: String,
    frequency: String,
    startDate: Date
  }],
  familyHistory: {
    type: String,
    maxlength: 1000
  },
  lifestyle: {
    smoking: {
      type: String,
      enum: ['never', 'former', 'current']
    },
    alcohol: {
      type: String,
      enum: ['never', 'occasional', 'regular']
    },
    exercise: {
      type: String,
      enum: ['sedentary', 'light', 'moderate', 'active']
    }
  },
  vitals: {
    height: Number, // cm
    weight: Number, // kg
    bmi: Number,
    bloodPressure: String, // "120/80"
    heartRate: Number,
    lastUpdated: Date
  },
  immunizations: [{
    name: String,
    date: Date,
    nextDue: Date
  }],
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Calculate BMI before saving
medicalHistorySchema.pre('save', function(next) {
  if (this.vitals && this.vitals.height && this.vitals.weight) {
    const heightInMeters = this.vitals.height / 100;
    this.vitals.bmi = (this.vitals.weight / (heightInMeters * heightInMeters)).toFixed(2);
  }
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('MedicalHistory', medicalHistorySchema);