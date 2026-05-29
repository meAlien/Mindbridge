const express = require('express');
const router = express.Router();
const JournalEntry = require('../models/JournalEntry');
const User = require('../models/User');
const { chatJSON, NIM_TASK_MODEL } = require('../utils/aiProvider');

router.get('/:userId', async (req, res) => {
  try {
    const entries = await JournalEntry.find({ userId: req.params.userId })
      .sort({ date: -1 })
      .limit(20);
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { userId, content } = req.body;

    const user = await User.findById(userId);

    const systemPrompt = `You are a sentiment analysis engine for an Indian college student journaling app.
You MUST respond with ONLY a single valid JSON object — no prose, no markdown fences, no explanation.
Schema:
{
  "sentiment": "positive" | "neutral" | "negative",
  "sentimentScore": number between 0.0 and 1.0,
  "emotions": string[]  // e.g. joy, sadness, anxiety, anger, fear, hope, gratitude, frustration, loneliness
  "insight": string     // warm, empathetic 2-3 sentence response in simple English
}`;

    const userPrompt = `Analyze this journal entry:\n"${content}"`;

    const fallback = {
      sentiment: 'neutral',
      sentimentScore: 0.5,
      emotions: [],
      insight: 'Thank you for sharing your thoughts.',
    };

    let sentimentResult = fallback;
    try {
      const { ok, data } = await chatJSON({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        model: NIM_TASK_MODEL,
        temperature: 0.5,
        maxTokens: 512,
        fallback,
      });
      if (ok && data) sentimentResult = { ...fallback, ...data };
    } catch (apiErr) {
      console.log('Sentiment AI error, using default:', apiErr.message);
    }

    const entry = new JournalEntry({
      userId,
      content,
      sentiment: sentimentResult.sentiment,
      sentimentScore: sentimentResult.sentimentScore,
      emotions: sentimentResult.emotions || [],
      insight: sentimentResult.insight,
    });

    await entry.save();
    res.status(201).json(entry);
  } catch (err) {
    console.error('Journal error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const entry = await JournalEntry.findByIdAndDelete(req.params.id);
    if (!entry) return res.status(404).json({ error: 'Entry not found' });
    res.json({ message: 'Entry deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
