const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Department = require('../models/Department');

router.get('/profile', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }
    const user = await User.findById(userId)
      .populate('department', 'name code faculty');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const enrollments = await Enrollment.find({ student: userId, status: 'active' })
      .populate('course', 'code name credits type')
      .populate('section', 'name academicYear semester')
      .sort({ enrolledAt: -1 });

    const departments = await Department.find().sort({ name: 1 });

    res.json({
      profile: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        badges: user.badges,
        points: user.points
      },
      academic: {
        department: user.department,
        rollNumber: user.rollNumber,
        programType: user.programType,
        academicYear: user.academicYear,
        semester: user.semester,
        section: user.section,
        batch: user.batch,
        phone: user.phone,
        address: user.address,
        dateOfBirth: user.dateOfBirth
      },
      enrollments,
      departments
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }

    const {
      department,
      rollNumber,
      programType,
      academicYear,
      semester,
      section,
      batch,
      phone,
      address,
      dateOfBirth,
      name,
      avatar
    } = req.body;

    const updateFields = {};
    if (department !== undefined) updateFields.department = department;
    if (rollNumber !== undefined) updateFields.rollNumber = rollNumber;
    if (programType !== undefined) updateFields.programType = programType;
    if (academicYear !== undefined) updateFields.academicYear = academicYear;
    if (semester !== undefined) updateFields.semester = semester;
    if (section !== undefined) updateFields.section = section;
    if (batch !== undefined) updateFields.batch = batch;
    if (phone !== undefined) updateFields.phone = phone;
    if (address !== undefined) updateFields.address = address;
    if (dateOfBirth !== undefined) updateFields.dateOfBirth = dateOfBirth;
    if (name !== undefined) updateFields.name = name;
    if (avatar !== undefined) updateFields.avatar = avatar;

    const user = await User.findByIdAndUpdate(
      userId,
      updateFields,
      { new: true }
    ).populate('department', 'name code faculty');

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/courses', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }

    const user = await User.findById(userId);
    const enrollments = await Enrollment.find({ student: userId, status: 'active' })
      .populate('course', 'code name credits type department semesterLevel yearLevel')
      .populate('section', 'name academicYear semester timeSlots')
      .sort({ enrolledAt: -1 });

    const currentPeriod = user.programType === 'semester'
      ? { type: 'Semester', value: user.semester }
      : { type: 'Year', value: user.academicYear };

    res.json({
      currentPeriod,
      totalCredits: enrollments.reduce((sum, e) => sum + (e.course?.credits || 0), 0),
      courses: enrollments
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/schedule', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }

    const enrollments = await Enrollment.find({ student: userId, status: 'active' })
      .populate({
        path: 'section',
        populate: { path: 'course', select: 'code name' }
      });

    const schedule = {};
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    days.forEach(day => { schedule[day] = []; });

    enrollments.forEach(enrollment => {
      if (enrollment.section?.timeSlots) {
        enrollment.section.timeSlots.forEach(slot => {
          if (schedule[slot.day]) {
            schedule[slot.day].push({
              course: enrollment.course?.code,
              courseName: enrollment.course?.name,
              section: enrollment.section.name,
              startTime: slot.startTime,
              endTime: slot.endTime,
              room: slot.room
            });
          }
        });
      }
    });

    Object.keys(schedule).forEach(day => {
      schedule[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });

    res.json(schedule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;