const User = require('../models/User');

const updateStreak = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;

  const now = new Date();
  const lastCheckIn = user.lastCheckIn;

  if (!lastCheckIn) {
    // First time check-in
    user.currentStreak = 1;
    user.points += 10;
  } else {
    const lastDate = new Date(lastCheckIn);
    const diffTime = Math.abs(now - lastDate);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      // Already checked in today
      return user;
    } else if (diffDays === 1) {
      // Consecutive check-in
      user.currentStreak += 1;
      user.points += 10 + (user.currentStreak * 2); // Bonus points for streaks
    } else {
      // Streak broken
      user.currentStreak = 1;
      user.points += 10;
    }
  }

  user.lastCheckIn = now;
  if (user.currentStreak > user.longestStreak) {
    user.longestStreak = user.currentStreak;
  }

  // Award badges based on streaks
  if (user.currentStreak === 7 && !user.badges.includes('7-day-warrior')) {
    user.badges.push('7-day-warrior');
    user.points += 50;
  } else if (user.currentStreak === 30 && !user.badges.includes('monthly-master')) {
    user.badges.push('monthly-master');
    user.points += 200;
  }

  await user.save();
  return user;
};

module.exports = { updateStreak };
