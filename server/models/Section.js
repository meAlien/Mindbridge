const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  name: { type: String, required: true },
  academicYear: { type: Number, required: true },
  semester: { type: Number, min: 1, max: 8, default: 1 },
  programType: { type: String, enum: ['semester', 'year'], default: 'semester' },
  timeSlots: [{
    day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
    startTime: { type: String },
    endTime: { type: String },
    room: { type: String }
  }],
  maxStudents: { type: Number, default: 60 },
  currentCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

sectionSchema.index({ course: 1, name: 1, academicYear: 1 }, { unique: true });

module.exports = mongoose.model('Section', sectionSchema);