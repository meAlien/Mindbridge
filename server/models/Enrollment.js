const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  rollNumber: { type: String, default: '' },
  status: { type: String, enum: ['active', 'completed', 'dropped', 'failed'], default: 'active' },
  attendance: { type: Number, default: 0 },
  grade: { type: String, default: null },
  enrolledAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null }
});

enrollmentSchema.index({ student: 1, course: 1 });
enrollmentSchema.index({ student: 1, section: 1 }, { unique: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);