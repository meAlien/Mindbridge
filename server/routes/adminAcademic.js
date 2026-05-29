const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const Course = require('../models/Course');
const Section = require('../models/Section');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');

router.get('/departments', async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    res.json(departments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/departments', async (req, res) => {
  try {
    const { name, code, faculty, description } = req.body;
    if (!name || !code) {
      return res.status(400).json({ error: 'Name and code are required' });
    }
    const existing = await Department.findOne({ code: code.toUpperCase() });
    if (existing) {
      return res.status(409).json({ error: 'Department code already exists' });
    }
    const department = new Department({ name, code, faculty, description });
    await department.save();
    res.status(201).json(department);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/departments/:id', async (req, res) => {
  try {
    const { name, faculty, description, isActive } = req.body;
    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { name, faculty, description, isActive },
      { new: true }
    );
    if (!department) {
      return res.status(404).json({ error: 'Department not found' });
    }
    res.json(department);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/departments/:id', async (req, res) => {
  try {
    const courses = await Course.find({ department: req.params.id });
    if (courses.length > 0) {
      return res.status(400).json({ error: 'Cannot delete department with associated courses' });
    }
    const department = await Department.findByIdAndDelete(req.params.id);
    if (!department) {
      return res.status(404).json({ error: 'Department not found' });
    }
    res.json({ message: 'Department deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/courses', async (req, res) => {
  try {
    const courses = await Course.find().populate('department', 'name code').sort({ code: 1 });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/courses/by-department/:deptId', async (req, res) => {
  try {
    const courses = await Course.find({ department: req.params.deptId, isActive: true })
      .populate('department', 'name code')
      .sort({ semesterLevel: 1 });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/courses', async (req, res) => {
  try {
    const { code, name, department, credits, programType, yearLevel, semesterLevel, type, description } = req.body;
    if (!code || !name || !department) {
      return res.status(400).json({ error: 'Code, name, and department are required' });
    }
    const existing = await Course.findOne({ code: code.toUpperCase() });
    if (existing) {
      return res.status(409).json({ error: 'Course code already exists' });
    }
    const course = new Course({
      code, name, department, credits, programType, yearLevel, semesterLevel, type, description
    });
    await course.save();
    const populated = await Course.findById(course._id).populate('department', 'name code');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/courses/:id', async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).populate('department', 'name code');
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/courses/:id', async (req, res) => {
  try {
    const sections = await Section.find({ course: req.params.id });
    if (sections.length > 0) {
      return res.status(400).json({ error: 'Cannot delete course with associated sections' });
    }
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    res.json({ message: 'Course deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sections', async (req, res) => {
  try {
    const sections = await Section.find()
      .populate('course', 'code name credits department')
      .sort({ academicYear: -1, course: 1 });
    res.json(sections);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/courses/:courseId/sections', async (req, res) => {
  try {
    const sections = await Section.find({ course: req.params.courseId })
      .sort({ academicYear: -1 });
    res.json(sections);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sections', async (req, res) => {
  try {
    const { course, name, academicYear, semester, programType, timeSlots, maxStudents } = req.body;
    if (!course || !name || !academicYear) {
      return res.status(400).json({ error: 'Course, name, and academic year are required' });
    }
    const existing = await Section.findOne({ course, name, academicYear });
    if (existing) {
      return res.status(409).json({ error: 'Section already exists for this course and year' });
    }
    const section = new Section({ course, name, academicYear, semester, programType, timeSlots, maxStudents });
    await section.save();
    const populated = await Section.findById(section._id).populate('course', 'code name');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/sections/:id', async (req, res) => {
  try {
    const section = await Section.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).populate('course', 'code name');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }
    res.json(section);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/sections/:id', async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ section: req.params.id, status: 'active' });
    if (enrollments.length > 0) {
      return res.status(400).json({ error: 'Cannot delete section with active enrollments' });
    }
    const section = await Section.findByIdAndDelete(req.params.id);
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }
    res.json({ message: 'Section deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/enrollments', async (req, res) => {
  try {
    const enrollments = await Enrollment.find()
      .populate('student', 'name email rollNumber')
      .populate('course', 'code name credits')
      .populate('section', 'name academicYear semester')
      .sort({ enrolledAt: -1 });
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/enrollments/students/:studentId', async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ student: req.params.studentId })
      .populate('course', 'code name credits department type')
      .populate('section', 'name academicYear semester')
      .sort({ enrolledAt: -1 });
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/enrollments', async (req, res) => {
  try {
    const { studentId, sectionId, courseId, rollNumber } = req.body;
    if (!studentId || !sectionId || !courseId) {
      return res.status(400).json({ error: 'Student, section, and course are required' });
    }
    const existing = await Enrollment.findOne({ student: studentId, section: sectionId });
    if (existing) {
      return res.status(409).json({ error: 'Student already enrolled in this section' });
    }
    const enrollment = new Enrollment({ student: studentId, section: sectionId, course: courseId, rollNumber });
    await enrollment.save();

    const section = await Section.findById(sectionId);
    if (section) {
      section.currentCount = (section.currentCount || 0) + 1;
      await section.save();
    }

    const populated = await Enrollment.findById(enrollment._id)
      .populate('student', 'name email')
      .populate('course', 'code name')
      .populate('section', 'name academicYear');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/enrollments/bulk', async (req, res) => {
  try {
    const { enrollments } = req.body;
    if (!enrollments || !Array.isArray(enrollments)) {
      return res.status(400).json({ error: 'Enrollments array is required' });
    }
    const results = [];
    for (const item of enrollments) {
      try {
        const existing = await Enrollment.findOne({ student: item.studentId, section: item.sectionId });
        if (existing) continue;
        const enrollment = new Enrollment({
          student: item.studentId,
          section: item.sectionId,
          course: item.courseId,
          rollNumber: item.rollNumber || ''
        });
        await enrollment.save();

        const section = await Section.findById(item.sectionId);
        if (section) {
          section.currentCount = (section.currentCount || 0) + 1;
          await section.save();
        }
        results.push(enrollment);
      } catch (e) {
        console.error('Enrollment error:', e.message);
      }
    }
    res.status(201).json({ message: `${results.length} students enrolled`, count: results.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/enrollments/:id', async (req, res) => {
  try {
    const { status, attendance, grade, rollNumber } = req.body;
    const enrollment = await Enrollment.findByIdAndUpdate(
      req.params.id,
      { status, attendance, grade, rollNumber, completedAt: status === 'completed' ? new Date() : null },
      { new: true }
    ).populate('student', 'name email').populate('course', 'code name').populate('section', 'name');
    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }
    res.json(enrollment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const totalDepartments = await Department.countDocuments();
    const totalCourses = await Course.countDocuments();
    const totalSections = await Section.countDocuments();
    const totalEnrollments = await Enrollment.countDocuments();
    const activeEnrollments = await Enrollment.countDocuments({ status: 'active' });

    const recentEnrollments = await Enrollment.find()
      .populate('student', 'name email')
      .populate('course', 'code name')
      .sort({ enrolledAt: -1 })
      .limit(10);

    res.json({
      totalDepartments,
      totalCourses,
      totalSections,
      totalEnrollments,
      activeEnrollments,
      recentEnrollments
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/students', async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .populate('department', 'name code')
      .sort({ name: 1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;