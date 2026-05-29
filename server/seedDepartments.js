require('dotenv').config();
const mongoose = require('mongoose');
const Department = require('./models/Department');

const DEPARTMENTS = [
  { name: 'Computer Science & Engineering', code: 'CSE', faculty: 'Engineering' },
  { name: 'Electronics & Communication', code: 'ECE', faculty: 'Engineering' },
  { name: 'Mechanical Engineering', code: 'ME', faculty: 'Engineering' },
  { name: 'Civil Engineering', code: 'CE', faculty: 'Engineering' },
  { name: 'Electrical Engineering', code: 'EE', faculty: 'Engineering' },
  { name: 'Business Administration', code: 'MBA', faculty: 'Management' },
  { name: 'Psychology & Behavioral Sciences', code: 'PSY', faculty: 'Liberal Arts' },
  { name: 'Humanities & Social Sciences', code: 'HSS', faculty: 'Liberal Arts' },
  { name: 'Physics & Mathematical Sciences', code: 'PMS', faculty: 'Basic Sciences' },
  { name: 'Chemical & Biological Sciences', code: 'CBS', faculty: 'Basic Sciences' },
];

const seedDepartments = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🌿 Connected to MongoDB for seeding departments...');
    
    // Clear existing departments (optional, but good for clean demo)
    await Department.deleteMany({});
    
    await Department.insertMany(DEPARTMENTS);
    console.log(`✅ Created ${DEPARTMENTS.length} university departments.`);
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedDepartments();
