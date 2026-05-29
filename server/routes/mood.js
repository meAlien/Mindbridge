const express = require('express');
const router = express.Router();
const MoodEntry = require('../models/MoodEntry');

const { updateStreak } = require('../utils/gamification');

router.get('/:userId', async (req, res) => {
  try {
    const entries = await MoodEntry.find({ userId: req.params.userId })
      .sort({ date: -1 })
      .limit(30);
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { userId, mood, reasonTags, note } = req.body;
    
    const entry = new MoodEntry({ userId, mood, reasonTags, note });
    await entry.save();
    
    // Update streak and points
    const updatedUser = await updateStreak(userId);
    
    res.status(201).json({ entry, user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


router.get('/streak/:userId', async (req, res) => {
  try {
    const lastEntry = await MoodEntry.findOne({ userId: req.params.userId })
      .sort({ date: -1 });
    res.json({ streak: lastEntry ? lastEntry.streak : 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;