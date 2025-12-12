const mongoose = require('mongoose');

// Medication Schema - Products available for purchase
const medicationSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  description: {
    type: String,
    maxlength: 500
  },
  price: { 
    type: Number, 
    required: true,
    min: 0
  },
  category: {
    type: String,
    enum: ['Painkiller', 'Antibiotic', 'Vitamin', 'Supplement', 'Chronic Disease', 'Other']
  },
  manufacturer: String,
  stock: { 
    type: Number, 
    default: 0,
    min: 0
  },
  prescriptionRequired: { 
    type: Boolean, 
    default: false 
  },
  dosageForm: {
    type: String,
    enum: ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Drops']
  },
  strength: String, // e.g., "500mg"
  imageUrl: String,
  reminderEnabled: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Order Schema - Customer orders
const orderSchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  items: [{
    medicationId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Medication',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true
    },
    reminderSettings: {
      enabled: {
        type: Boolean,
        default: false
      },
      times: [String], // ["09:00", "21:00"]
      frequency: {
        type: String,
        enum: ['daily', 'twice-daily', 'thrice-daily', 'weekly']
      }
    }
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  deliveryAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    phone: String
  },
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], 
    default: 'pending' 
  },
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'completed', 'failed', 'refunded'], 
    default: 'pending' 
  },
  paymentId: String,
  paymentMethod: {
    type: String,
    enum: ['card', 'upi', 'netbanking', 'cod']
  },
  trackingNumber: String,
  prescriptionImageUrl: String, // For prescription-required medicines
  estimatedDelivery: Date,
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

const Medication = mongoose.model('Medication', medicationSchema);
const Order = mongoose.model('Order', orderSchema);

module.exports = { Medication, Order };