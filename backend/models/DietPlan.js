const mongoose = require('mongoose');

const dietPlanSchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  illness: {
    type: String,
    required: true
  },
  duration: {
    type: String,
    default: '7 days'
  }, // e.g., "7 days", "30 days"
  plan: [{
    day: {
      type: String,
      required: true
    }, // "Day 1", "Monday", etc.
    meals: {
      breakfast: {
        items: [String],
        time: String,
        calories: Number
      },
      midMorningSnack: {
        items: [String],
        time: String,
        calories: Number
      },
      lunch: {
        items: [String],
        time: String,
        calories: Number
      },
      eveningSnack: {
        items: [String],
        time: String,
        calories: Number
      },
      dinner: {
        items: [String],
        time: String,
        calories: Number
      }
    },
    totalCalories: Number,
    waterIntake: String // e.g., "8 glasses"
  }],
  restrictions: [{
    type: String
  }], // Foods to avoid
  recommendations: [{
    type: String
  }], // Additional health tips
  supplements: [{
    name: String,
    dosage: String,
    timing: String
  }],
  notes: {
    type: String,
    maxlength: 1000
  },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Doctor' 
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('DietPlan', dietPlanSchema);