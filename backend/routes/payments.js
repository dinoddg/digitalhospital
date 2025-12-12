const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Appointment = require('../models/Appointment');
const { Order } = require('../models/Medication');
const { auth, isPatient } = require('../middleware/auth');

const router = express.Router();

// Create payment intent for appointment
router.post('/appointment/create-intent', auth, isPatient, async (req, res) => {
  try {
    const { appointmentId } = req.body;

    const appointment = await Appointment.findById(appointmentId)
      .populate('doctorId', 'consultationFee');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (appointment.paymentStatus === 'completed') {
      return res.status(400).json({ message: 'Payment already completed' });
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: appointment.amount * 100, // Convert to paise/cents
      currency: 'inr',
      metadata: {
        appointmentId: appointment._id.toString(),
        patientId: req.user._id.toString(),
        type: 'appointment'
      }
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      amount: appointment.amount
    });
  } catch (error) {
    console.error('Payment intent error:', error);
    res.status(500).json({ message: 'Error creating payment intent' });
  }
});

// Confirm appointment payment
router.post('/appointment/confirm', auth, isPatient, async (req, res) => {
  try {
    const { appointmentId, paymentIntentId } = req.body;

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Verify payment with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      appointment.paymentStatus = 'completed';
      appointment.paymentId = paymentIntentId;
      await appointment.save();

      res.json({ 
        message: 'Payment confirmed successfully', 
        appointment 
      });
    } else {
      res.status(400).json({ 
        message: 'Payment not completed', 
        status: paymentIntent.status 
      });
    }
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({ message: 'Error confirming payment' });
  }
});

// Create payment intent for medication order
router.post('/order/create-intent', auth, isPatient, async (req, res) => {
  try {
    const { orderId } = req.body;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (order.paymentStatus === 'completed') {
      return res.status(400).json({ message: 'Payment already completed' });
    }

    if (order.paymentMethod === 'cod') {
      return res.status(400).json({ message: 'This is a Cash on Delivery order' });
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: order.totalAmount * 100, // Convert to paise/cents
      currency: 'inr',
      metadata: {
        orderId: order._id.toString(),
        patientId: req.user._id.toString(),
        type: 'medication_order'
      }
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      amount: order.totalAmount
    });
  } catch (error) {
    console.error('Payment intent error:', error);
    res.status(500).json({ message: 'Error creating payment intent' });
  }
});

// Confirm order payment
router.post('/order/confirm', auth, isPatient, async (req, res) => {
  try {
    const { orderId, paymentIntentId } = req.body;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Verify payment with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      order.paymentStatus = 'completed';
      order.paymentId = paymentIntentId;
      order.status = 'processing';
      await order.save();

      res.json({ 
        message: 'Payment confirmed successfully', 
        order 
      });
    } else {
      res.status(400).json({ 
        message: 'Payment not completed', 
        status: paymentIntent.status 
      });
    }
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({ message: 'Error confirming payment' });
  }
});

// Webhook to handle Stripe events (for production use)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object;
      console.log('Payment succeeded:', paymentIntent.id);
      
      // Update appointment or order status based on metadata
      if (paymentIntent.metadata.type === 'appointment') {
        await Appointment.findByIdAndUpdate(
          paymentIntent.metadata.appointmentId,
          { 
            paymentStatus: 'completed',
            paymentId: paymentIntent.id
          }
        );
      } else if (paymentIntent.metadata.type === 'medication_order') {
        await Order.findByIdAndUpdate(
          paymentIntent.metadata.orderId,
          { 
            paymentStatus: 'completed',
            paymentId: paymentIntent.id,
            status: 'processing'
          }
        );
      }
      break;

    case 'payment_intent.payment_failed':
      const failedPayment = event.data.object;
      console.log('Payment failed:', failedPayment.id);
      
      // Update status to failed
      if (failedPayment.metadata.type === 'appointment') {
        await Appointment.findByIdAndUpdate(
          failedPayment.metadata.appointmentId,
          { paymentStatus: 'failed' }
        );
      } else if (failedPayment.metadata.type === 'medication_order') {
        await Order.findByIdAndUpdate(
          failedPayment.metadata.orderId,
          { paymentStatus: 'failed' }
        );
      }
      break;

    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
});

// Get payment history for patient
router.get('/history', auth, isPatient, async (req, res) => {
  try {
    const appointments = await Appointment.find({
      patientId: req.user._id,
      paymentStatus: 'completed'
    })
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' }
      })
      .select('date timeSlot amount paymentId paymentStatus createdAt')
      .sort({ createdAt: -1 });

    const orders = await Order.find({
      patientId: req.user._id,
      paymentStatus: 'completed'
    })
      .select('totalAmount paymentId paymentStatus createdAt')
      .sort({ createdAt: -1 });

    const history = [
      ...appointments.map(apt => ({
        type: 'appointment',
        id: apt._id,
        amount: apt.amount,
        paymentId: apt.paymentId,
        date: apt.createdAt,
        description: `Consultation with Dr. ${apt.doctorId?.userId?.name || 'Unknown'}`
      })),
      ...orders.map(order => ({
        type: 'order',
        id: order._id,
        amount: order.totalAmount,
        paymentId: order.paymentId,
        date: order.createdAt,
        description: 'Medication Order'
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json(history);
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({ message: 'Error fetching payment history' });
  }
});

module.exports = router;