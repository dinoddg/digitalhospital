const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    unique: true
  },
  specialization: { 
    type: String, 
    required: true 
  },
  qualification: {
    type: String,
    required: true
  },
  experience: {
    type: Number,
    default: 0
  }, // years
  consultationFee: { 
    type: Number, 
    required: true,
    default: 500
  },
  availability: [{
    day: { 
      type: String, 
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] 
    },
    slots: [{
      startTime: String, // Format: "09:00"
      endTime: String,   // Format: "09:30"
      isBooked: { 
        type: Boolean, 
        default: false 
      }
    }]
  }],
  rating: { 
    type: Number, 
    default: 0,
    min: 0,
    max: 5
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  about: {
    type: String,
    maxlength: 500
  },
  hospital: String,
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Doctor', doctorSchema);