const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const MoodEntry = require('../models/MoodEntry');
const QuizResult = require('../models/QuizResult');
const JournalEntry = require('../models/JournalEntry');
const Appointment = require('../models/Appointment');

router.get('/', async (req, res) => {
  try {
    const students = await User.find({ role: 'student', isActive: true })
      .populate('department', 'name code')
      .sort({ name: 1 });

    const enrichedStudents = await Promise.all(students.map(async (student) => {
      const enrollments = await Enrollment.find({ student: student._id, status: 'active' })
        .populate('course', 'code name');

      const moodEntries = await MoodEntry.find({ userId: student._id })
        .sort({ date: -1 })
        .limit(7);

      const avgMood = moodEntries.length > 0
        ? (moodEntries.reduce((sum, m) => sum + m.mood, 0) / moodEntries.length).toFixed(1)
        : null;

      const recentQuiz = await QuizResult.findOne({ userId: student._id })
        .sort({ date: -1 });

      const upcomingAppointments = await Appointment.countDocuments({
        studentId: student._id,
        status: { $in: ['pending', 'confirmed'] }
      });

      return {
        _id: student._id,
        name: student.name,
        email: student.email,
        avatar: student.avatar,
        department: student.department,
        rollNumber: student.rollNumber,
        academicYear: student.academicYear,
        semester: student.semester,
        programType: student.programType,
        section: student.section,
        batch: student.batch,
        enrollments: enrollments.map(e => ({
          course: e.course,
          section: e.section,
          rollNumber: e.rollNumber
        })),
        mentalHealth: {
          avgMood: avgMood ? parseFloat(avgMood) : null,
          recentMood: moodEntries.length > 0 ? moodEntries[0].mood : null,
          lastQuiz: recentQuiz ? { type: recentQuiz.quizType, severity: recentQuiz.severity, date: recentQuiz.date } : null,
          upcomingAppointments
        }
      };
    }));

    res.json(enrichedStudents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const student = await User.findById(req.params.id)
      .populate('department', 'name code faculty');

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    if (student.role !== 'student') {
      return res.status(400).json({ error: 'User is not a student' });
    }

    const enrollments = await Enrollment.find({ student: student._id })
      .populate('course', 'code name credits type department')
      .populate('section', 'name academicYear semester timeSlots')
      .sort({ enrolledAt: -1 });

    const moodEntries = await MoodEntry.find({ userId: student._id })
      .sort({ date: -1 })
      .limit(30);

    const avgMood = moodEntries.length > 0
      ? (moodEntries.reduce((sum, m) => sum + m.mood, 0) / moodEntries.length).toFixed(1)
      : null;

    const streakEntry = await MoodEntry.findOne({ userId: student._id }).sort({ date: -1 });
    const streak = streakEntry?.streak || 0;

    const quizzes = await QuizResult.find({ userId: student._id })
      .sort({ date: -1 })
      .limit(10);

    const journals = await JournalEntry.find({ userId: student._id })
      .sort({ date: -1 })
      .limit(5);

    const appointments = await Appointment.find({ studentId: student._id })
      .populate('counsellorId', 'name email specialization')
      .sort({ date: -1 })
      .limit(10);

    const recentMoodHistory = moodEntries.slice(0, 14).map(m => ({
      mood: m.mood,
      date: m.date
    }));

    let riskLevel = 'low';
    const severeQuiz = quizzes.find(q =>
      (q.quizType === 'PHQ-9' && q.score >= 20) ||
      (q.quizType === 'GAD-7' && q.score >= 15) ||
      (q.quizType === 'PSS-10' && q.score >= 30)
    );
    if (severeQuiz || (avgMood && parseFloat(avgMood) < 2)) {
      riskLevel = 'high';
    } else if (quizzes.some(q => q.severity === 'moderate') || (avgMood && parseFloat(avgMood) < 3)) {
      riskLevel = 'medium';
    }

    res.json({
      profile: {
        _id: student._id,
        name: student.name,
        email: student.email,
        avatar: student.avatar,
        phone: student.phone,
        dateOfBirth: student.dateOfBirth,
        createdAt: student.createdAt
      },
      academic: {
        department: student.department,
        rollNumber: student.rollNumber,
        programType: student.programType,
        academicYear: student.academicYear,
        semester: student.semester,
        section: student.section,
        batch: student.batch
      },
      enrollments,
      mentalHealth: {
        avgMood: avgMood ? parseFloat(avgMood) : null,
        currentStreak: streak,
        riskLevel,
        recentMoodHistory,
        quizzes: quizzes.map(q => ({
          quizType: q.quizType,
          score: q.score,
          severity: q.severity,
          date: q.date
        })),
        journals: journals.map(j => ({
          content: j.content.substring(0, 100),
          sentiment: j.sentiment,
          date: j.date
        })),
        appointments: appointments.map(a => ({
          counsellor: a.counsellorId,
          date: a.date,
          timeSlot: a.timeSlot,
          status: a.status,
          notes: a.notes
        }))
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;