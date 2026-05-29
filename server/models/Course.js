const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  name: { type: String, required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  credits: { type: Number, default: 3, min: 1, max: 10 },
  programType: { type: String, enum: ['semester', 'year'], default: 'semester' },
  yearLevel: { type: Number, min: 1, max: 5, default: 1 },
  semesterLevel: { type: Number, min: 1, max: 8, default: 1 },
  type: { type: String, enum: ['core', 'elective', 'lab', 'project'], default: 'core' },
  description: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Course', courseSchema);