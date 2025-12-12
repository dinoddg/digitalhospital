const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { auth, isPatient, isDoctor } = require('../middleware/auth');
const nodemailer = require('nodemailer');
const cron = require('node-cron');

const router = express.Router();

// Email transporter setup
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Book appointment (Patient)
router.post('/', auth, isPatient, async (req, res) => {
  try {
    const { doctorId, date, timeSlot, symptoms } = req.body;

    if (!doctorId || !date || !timeSlot) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId).populate('userId');
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Check if slot is available
    const appointmentDate = new Date(date);
    const dayName = appointmentDate.toLocaleDateString('en-US', { weekday: 'long' });
    
    const dayAvailability = doctor.availability.find(a => a.day === dayName);
    if (!dayAvailability) {
      return res.status(400).json({ message: 'Doctor not available on this day' });
    }

    const slot = dayAvailability.slots.find(s => 
      `${s.startTime}-${s.endTime}` === timeSlot && !s.isBooked
    );
    
    if (!slot) {
      return res.status(400).json({ message: 'This time slot is not available' });
    }

    // Create appointment
    const appointment = new Appointment({
      patientId: req.user._id,
      doctorId,
      date: appointmentDate,
      timeSlot,
      symptoms,
      amount: doctor.consultationFee
    });

    await appointment.save();

    // Mark slot as booked
    slot.isBooked = true;
    await doctor.save();

    // Send confirmation email to patient
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: req.user.email,
        subject: 'Appointment Booking Confirmation',
        html: `
          <h2>Appointment Confirmed</h2>
          <p>Dear ${req.user.name},</p>
          <p>Your appointment has been booked successfully!</p>
          <p><strong>Doctor:</strong> Dr. ${doctor.userId.name}</p>
          <p><strong>Specialization:</strong> ${doctor.specialization}</p>
          <p><strong>Date:</strong> ${appointmentDate.toDateString()}</p>
          <p><strong>Time:</strong> ${timeSlot}</p>
          <p><strong>Consultation Fee:</strong> ₹${doctor.consultationFee}</p>
          <p>Please wait for the doctor to confirm your appointment.</p>
        `
      });
    } catch (emailError) {
      console.error('Email send error:', emailError);
    }

    res.status(201).json({ 
      message: 'Appointment booked successfully', 
      appointment 
    });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({ message: 'Error booking appointment' });
  }
});

// Get patient's appointments
router.get('/patient/my-appointments', auth, isPatient, async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = { patientId: req.user._id };
    if (status) {
      query.status = status;
    }

    const appointments = await Appointment.find(query)
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name email phone' }
      })
      .sort({ date: -1 });

    res.json(appointments);
  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Error fetching appointments' });
  }
});

// Get doctor's appointments
router.get('/doctor/my-appointments', auth, isDoctor, async (req, res) => {
  try {
    const { status } = req.query;
    
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    let query = { doctorId: doctor._id };
    if (status) {
      query.status = status;
    }

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name email phone')
      .sort({ date: -1 });

    res.json(appointments);
  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Error fetching appointments' });
  }
});

// Update appointment status (Doctor)
router.patch('/:id/status', auth, isDoctor, async (req, res) => {
  try {
    const { status, notes, diagnosis, prescription } = req.body;

    if (!['confirmed', 'cancelled', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const appointment = await Appointment.findById(req.params.id)
      .populate('patientId', 'email name');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (appointment.doctorId.toString() !== doctor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    appointment.status = status;
    if (notes) appointment.notes = notes;
    if (diagnosis) appointment.diagnosis = diagnosis;
    if (prescription) appointment.prescription = prescription;

    await appointment.save();

    // If cancelled, free up the slot
    if (status === 'cancelled') {
      const dayName = appointment.date.toLocaleDateString('en-US', { weekday: 'long' });
      const dayAvailability = doctor.availability.find(a => a.day === dayName);
      
      if (dayAvailability) {
        const slot = dayAvailability.slots.find(s => 
          `${s.startTime}-${s.endTime}` === appointment.timeSlot
        );
        if (slot) {
          slot.isBooked = false;
          await doctor.save();
        }
      }
    }

    // Send email notification
    try {
      const statusMessages = {
        confirmed: 'Your appointment has been confirmed by the doctor.',
        cancelled: 'Your appointment has been cancelled.',
        completed: 'Your appointment has been completed.'
      };

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: appointment.patientId.email,
        subject: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        html: `
          <h2>Appointment Update</h2>
          <p>Dear ${appointment.patientId.name},</p>
          <p>${statusMessages[status]}</p>
          <p><strong>Date:</strong> ${appointment.date.toDateString()}</p>
          <p><strong>Time:</strong> ${appointment.timeSlot}</p>
          ${diagnosis ? `<p><strong>Diagnosis:</strong> ${diagnosis}</p>` : ''}
          ${prescription ? `<p><strong>Prescription:</strong> ${prescription}</p>` : ''}
        `
      });
    } catch (emailError) {
      console.error('Email error:', emailError);
    }

    res.json({ 
      message: `Appointment ${status} successfully`, 
      appointment 
    });
  } catch (error) {
    console.error('Error updating appointment:', error);
    res.status(500).json({ message: 'Error updating appointment status' });
  }
});

// Cancel appointment (Patient)
router.patch('/:id/cancel', auth, isPatient, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({ message: 'Cannot cancel completed appointment' });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    // Free up the slot
    const doctor = await Doctor.findById(appointment.doctorId);
    const dayName = appointment.date.toLocaleDateString('en-US', { weekday: 'long' });
    const dayAvailability = doctor.availability.find(a => a.day === dayName);
    
    if (dayAvailability) {
      const slot = dayAvailability.slots.find(s => 
        `${s.startTime}-${s.endTime}` === appointment.timeSlot
      );
      if (slot) {
        slot.isBooked = false;
        await doctor.save();
      }
    }

    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ message: 'Error cancelling appointment' });
  }
});

// Get single appointment details
router.get('/:id', auth, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patientId', 'name email phone')
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name email phone' }
      });

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Check authorization
    const doctor = await Doctor.findOne({ userId: req.user._id });
    const isAuthorized = 
      appointment.patientId._id.toString() === req.user._id.toString() ||
      (doctor && appointment.doctorId._id.toString() === doctor._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching appointment' });
  }
});

// Appointment reminder cron job - Runs every hour
cron.schedule('0 * * * *', async () => {
  try {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

    // Find appointments for tomorrow that haven't sent reminder
    const appointments = await Appointment.find({
      date: { $gte: tomorrow, $lt: dayAfterTomorrow },
      status: 'confirmed',
      reminderSent: false
    })
      .populate('patientId', 'email name')
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' }
      });

    for (const apt of appointments) {
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: apt.patientId.email,
          subject: 'Appointment Reminder - Tomorrow',
          html: `
            <h2>Appointment Reminder</h2>
            <p>Dear ${apt.patientId.name},</p>
            <p>This is a reminder that you have an appointment tomorrow.</p>
            <p><strong>Doctor:</strong> Dr. ${apt.doctorId.userId.name}</p>
            <p><strong>Date:</strong> ${apt.date.toDateString()}</p>
            <p><strong>Time:</strong> ${apt.timeSlot}</p>
            <p>Please be on time. If you need to cancel, please do so in advance.</p>
          `
        });

        apt.reminderSent = true;
        await apt.save();
      } catch (error) {
        console.error(`Failed to send reminder for appointment ${apt._id}:`, error);
      }
    }

    console.log(`Sent ${appointments.length} appointment reminders`);
  } catch (error) {
    console.error('Reminder cron error:', error);
  }
});

module.exports = router;