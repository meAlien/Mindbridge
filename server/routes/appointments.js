const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const User = require('../models/User');

router.get('/', async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('studentId', 'name email')
      .populate('counsellorId', 'name email')
      .sort({ date: 1 });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/student/:studentId', async (req, res) => {
  try {
    const appointments = await Appointment.find({ studentId: req.params.studentId })
      .populate('counsellorId', 'name email')
      .sort({ date: 1 });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/counsellor/:counsellorId', async (req, res) => {
  try {
    const appointments = await Appointment.find({ counsellorId: req.params.counsellorId })
      .populate('studentId', 'name email')
      .sort({ date: 1 });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { studentId, counsellorId, date, timeSlot } = req.body;

    const existingAppointment = await Appointment.findOne({
      counsellorId,
      date,
      timeSlot,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingAppointment) {
      return res.status(409).json({ 
        error: 'This time slot is already booked. Please choose a different time.',
        conflictWith: existingAppointment._id
      });
    }

    const appointment = new Appointment({ studentId, counsellorId, date, timeSlot });
    await appointment.save();
    res.status(201).json(appointment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { status, notes, sessionNotes, followUpDate, referral, sharedWithStudent } = req.body;
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status, notes, sessionNotes, followUpDate, referral, sharedWithStudent },
      { new: true }
    );
    res.json(appointment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/counsellors', async (req, res) => {
  try {
    const counsellors = await User.find({ role: 'counsellor' });
    res.json(counsellors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/availability/:counsellorId/:date', async (req, res) => {
  try {
    const { counsellorId, date } = req.params;
    const bookedSlots = await Appointment.find({
      counsellorId,
      date,
      status: { $in: ['pending', 'confirmed'] }
    }).select('timeSlot');

    const bookedTimeSlots = bookedSlots.map(a => a.timeSlot);
    res.json({ bookedSlots: bookedTimeSlots });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/rate', async (req, res) => {
  try {
    const { rating, review } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    if (appointment.status !== 'completed') {
      return res.status(400).json({ error: 'Only completed appointments can be rated' });
    }

    appointment.rating = Number(rating);
    appointment.review = review;
    await appointment.save();

    // Update counsellor's average rating
    const ratedAppointments = await Appointment.find({ 
      counsellorId: appointment.counsellorId, 
      rating: { $exists: true, $ne: null } 
    });
    
    let avgRating = 5;
    if (ratedAppointments.length > 0) {
      avgRating = ratedAppointments.reduce((sum, apt) => sum + apt.rating, 0) / ratedAppointments.length;
    }
    
    await User.findByIdAndUpdate(appointment.counsellorId, { 
      rating: Number(avgRating.toFixed(1)),
      totalSessions: await Appointment.countDocuments({ counsellorId: appointment.counsellorId, status: 'completed' })
    });

    res.json(appointment);
  } catch (err) {
    console.error("Rating Error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;