const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, default: null },
  role: { type: String, enum: ['student', 'counsellor', 'admin'], default: 'student' },
  isActive: { type: Boolean, default: true },
  avatar: { type: String, default: '' },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
  rollNumber: { type: String, default: '' },
  programType: { type: String, enum: ['semester', 'year'], default: 'semester' },
  academicYear: { type: Number, min: 1, max: 5, default: null },
  semester: { type: Number, min: 1, max: 8, default: null },
  section: { type: String, default: '' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  dateOfBirth: { type: Date, default: null },
  batch: { type: String, default: '' },
  specialisation: { type: String, default: '' },
  // Counsellor specific fields
  specialization: { type: String, default: '' },
  bio: { type: String, default: '' },
  experience: { type: String, default: '' },
  rating: { type: Number, default: 4.5 },
  totalSessions: { type: Number, default: 0 },
  availabilityStatus: { type: String, enum: ['available', 'busy', 'offline'], default: 'available' },
  badges: [{ type: String }],
  points: { type: Number, default: 0 },
  currentStreak: { type: Number, default: 0 },
  longestStreak: { type: Number, default: 0 },
  lastCheckIn: { type: Date, default: null },
  narrativeSummary: { type: String, default: '' },
  coreMemory: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);