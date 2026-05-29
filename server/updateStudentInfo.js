require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Department = require('./models/Department');

const assignAcademicInfo = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🌿 Connected to MongoDB for assigning academic info...');
    
    const departments = await Department.find();
    if (departments.length === 0) {
      console.error('❌ No departments found. Please run seedDepartments.js first.');
      process.exit(1);
    }
    
    const students = await User.find({ role: 'student' });
    console.log(`📊 Found ${students.length} students to update.`);
    
    for (const student of students) {
      const randomDept = departments[Math.floor(Math.random() * departments.length)];
      const randomYear = Math.floor(Math.random() * 4) + 1; // 1 to 4
      
      await User.findByIdAndUpdate(student._id, {
        department: randomDept._id,
        academicYear: randomYear
      });
      console.log(`✅ Updated ${student.name}: ${randomDept.code}, Year ${randomYear}`);
    }
    
    console.log('✨ All students updated with random departments and years.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Update error:', err);
    process.exit(1);
  }
};

assignAcademicInfo();
