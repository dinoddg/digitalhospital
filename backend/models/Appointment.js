const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  doctorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Doctor', 
    required: true 
  },
  date: { 
    type: Date, 
    required: true 
  },
  timeSlot: { 
    type: String, 
    required: true 
  }, // Format: "09:00-09:30"
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'cancelled', 'completed'], 
    default: 'pending' 
  },
  symptoms: {
    type: String,
    maxlength: 500
  },
  diagnosis: String,
  prescription: String,
  notes: String,
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'completed', 'refunded'], 
    default: 'pending' 
  },
  paymentId: String,
  amount: Number,
  reminderSent: {
    type: Boolean,
    default: false
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Index for faster queries
appointmentSchema.index({ patientId: 1, date: -1 });
appointmentSchema.index({ doctorId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);