require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Department = require('./models/Department');
const MoodEntry = require('./models/MoodEntry');
const QuizResult = require('./models/QuizResult');

const STUDENT_NAMES = [
  'Aravind', 'Bhavana', 'Chaitanya', 'Deepika', 'Eswar', 'Farzana', 'Gautam', 'Harini', 'Ishaan', 'Jasmine',
  'Karthik', 'Lavanya', 'Manoj', 'Nandini', 'Omkar', 'Pooja', 'Quasim', 'Riya', 'Suresh', 'Tanvi',
  'Uday', 'Vaishali', 'Waseem', 'Xavier', 'Yash', 'Zoya', 'Aditi', 'Bharat', 'Chetna', 'Daksh',
  'Ekta', 'Faizan', 'Gauri', 'Hemant', 'Indu', 'Jatin', 'Kavita', 'Lokesh', 'Megha', 'Nitin',
  'Ojas', 'Prachi', 'Raghav', 'Swati', 'Tarun', 'Urvi', 'Vineet', 'Winnie', 'Yuvraj', 'Zara'
];

const seedLargeData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🌿 Connected to MongoDB for large-scale seeding...');
    
    const departments = await Department.find();
    if (departments.length === 0) {
      console.error('❌ No departments found. Run seedDepartments.js first.');
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash('password123', 10);
    
    console.log('⏳ Creating 50 students with historical data...');
    
    for (let i = 0; i < STUDENT_NAMES.length; i++) {
      const name = STUDENT_NAMES[i];
      const dept = departments[Math.floor(Math.random() * departments.length)];
      const year = Math.floor(Math.random() * 4) + 1;
      
      const user = await User.create({
        name,
        email: `${name.toLowerCase()}${i}@university.edu`,
        password: hashedPassword,
        role: 'student',
        department: dept._id,
        academicYear: year
      });

      // Seed 14 days of mood for each student
      const moodEntries = [];
      for (let d = 0; d < 14; d++) {
        const date = new Date();
        date.setDate(date.getDate() - d);
        
        // Random mood but somewhat consistent for a student
        const baseMood = Math.floor(Math.random() * 3) + 2; // 2, 3, 4
        const mood = Math.max(1, Math.min(5, baseMood + (Math.random() > 0.8 ? -1 : 0)));

        moodEntries.push({
          userId: user._id,
          mood,
          date,
          reasonTags: ['academic']
        });
      }
      await MoodEntry.insertMany(moodEntries);

      // Seed 1-2 random quizzes
      if (Math.random() > 0.3) {
        const quizType = ['PHQ-9', 'GAD-7', 'PSS-10'][Math.floor(Math.random() * 3)];
        const score = Math.floor(Math.random() * 20) + 5;
        const severity = score < 10 ? 'mild' : score < 15 ? 'moderate' : 'severe';
        
        await QuizResult.create({
          userId: user._id,
          quizType,
          score,
          severity,
          date: new Date()
        });
      }

      if (i % 10 === 0) console.log(`...processed ${i} students`);
    }

    console.log('✅ Successfully seeded 50 students with academic and wellness data.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedLargeData();
