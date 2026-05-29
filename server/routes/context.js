const express = require('express');
const router = express.Router();
const MoodEntry = require('../models/MoodEntry');
const JournalEntry = require('../models/JournalEntry');
const QuizResult = require('../models/QuizResult');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const ChatHistory = require('../models/ChatHistory');
const ForumPost = require('../models/ForumPost');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

/* ─── Constants ──────────────────────────────────────────────────── */
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const TOPIC_MAP = {
  'exam-stress': 'Academic Pressure',
  'career': 'Career Anxiety',
  'relationships': 'Social / Relational',
  'family': 'Family Dynamics',
  'sleep': 'Sleep & Recovery',
  'self-care': 'Self-Care & Wellness',
  'mindfulness': 'Mindfulness & Meditation',
  'general': 'General Wellbeing',
};

const MOOD_LABELS = { 1: 'very low', 2: 'low', 3: 'neutral', 4: 'good', 5: 'great' };

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   PII Scrubber — erase phone numbers, emails, and addresses
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function scrubPii(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/\b[\w.-]+@[\w.-]+\.\w{2,}\b/g, '[EMAIL]')            // emails
    .replace(/\b(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[PHONE]')  // phone
    .replace(/\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd|blvd|lane|ln|drive|dr)\b/gi, '[ADDRESS]'); // street addresses
}

/* ─── Helper: compute mood trend from array ──────────────────────── */
function analyzeMoodPulse(moods) {
  if (!moods || moods.length === 0) return { avg: null, trend: 'Unknown', count: 0, latestReasons: [], latestScore: null, latestNote: null };

  const scores = moods.map(m => m.mood);
  const avg = +(scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(1);
  const count = moods.length;
  const latest = moods[moods.length - 1];
  const latestReasons = latest?.reasonTags || [];
  const latestScore = latest?.mood || null;
  const latestNote = latest?.note || null;

  if (scores.length < 2) return { avg, trend: 'Insufficient Data', count, latestReasons, latestScore, latestNote };

  const mid = Math.floor(scores.length / 2);
  const firstHalf = scores.slice(0, mid);
  const secondHalf = scores.slice(mid);
  const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
  const delta = secondAvg - firstAvg;

  const mean = avg;
  const variance = scores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) / scores.length;
  const stdDev = Math.sqrt(variance);

  let trend;
  if (stdDev > 1.2) trend = 'Volatile';
  else if (delta > 0.4) trend = 'Improving';
  else if (delta < -0.4) trend = 'Declining';
  else trend = 'Stable';

  return { avg, trend, count, latestReasons, latestScore, latestNote, stdDev: +stdDev.toFixed(2) };
}

/* ─── Helper: compute composite clinical risk ────────────────────── */
function computeClinicalRisk(quizResults) {
  if (!quizResults || quizResults.length === 0) return { level: 'none', flags: [], severity: 'none', signals: [] };

  const SEVERE_SET = new Set(['severe', 'extremely_severe', 'critical', 'very_high', 'high', 'poor']);
  const MODERATE_SET = new Set(['moderate', 'concern', 'fair']);
  const flags = [];
  const signals = [];
  let hasSevere = false;
  let hasModerate = false;

  for (const q of quizResults) {
    flags.push(`[${q.quizType}] ${q.severity} (score: ${q.score})`);
    signals.push(`${q.quizType}: ${q.severity}`);
    if (SEVERE_SET.has(q.severity)) hasSevere = true;
    if (MODERATE_SET.has(q.severity)) hasModerate = true;
  }

  let level = 'none';
  let severity = 'none';
  if (hasSevere) { level = 'critical'; severity = 'severe'; }
  else if (hasModerate) { level = 'elevated'; severity = 'moderate'; }
  else { level = 'watch'; severity = 'mild'; }

  return { level, flags, severity, signals };
}

/* ─── Helper: extract journal themes + insights ──────────────────── */
function extractJournalThemes(journals) {
  if (!journals || journals.length === 0) return null;

  const emotionCounts = {};
  const themes = [];

  for (const j of journals) {
    (j.emotions || []).forEach(e => {
      emotionCounts[e] = (emotionCounts[e] || 0) + 1;
    });

    themes.push({
      sentiment: j.sentiment,
      emotions: j.emotions || [],
      insight: j.insight ? scrubPii(j.insight) : null,
      snippet: j.content ? scrubPii(j.content.substring(0, 100) + (j.content.length > 100 ? '…' : '')) : '',
      date: j.date,
    });
  }

  const dominantEmotion = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  const sentimentBreakdown = {
    positive: journals.filter(j => j.sentiment === 'positive').length,
    neutral: journals.filter(j => j.sentiment === 'neutral').length,
    negative: journals.filter(j => j.sentiment === 'negative').length,
  };

  return { themes: themes.slice(0, 3), dominantEmotion, sentimentBreakdown };
}

/* ─── Helper: map forum posts to psychological topics ────────────── */
function mapForumFootprint(posts) {
  if (!posts || posts.length === 0) return null;

  return posts.slice(0, 5).map(p => ({
    category: p.category,
    psychologicalTheme: TOPIC_MAP[p.category] || 'General Wellbeing',
    snippet: p.content ? scrubPii(p.content.substring(0, 80) + (p.content.length > 80 ? '…' : '')) : '',
    date: p.date || p.createdAt,
  }));
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   MAIN: Convert structured context → [SUPERVISOR_CONTEXT] format
   Matches the refined schema from the architecture doc.
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function contextToPromptBlock(ctx) {
  const lines = [];
  lines.push('[CONTEXT]');

  // Identity
  if (ctx.tier0_identity) {
    const id = ctx.tier0_identity;
    lines.push(`Name: ${id.name}`);
  }

  // Re-engagement
  if (ctx.tier6_engagement?.daysSinceLastChat > 1) {
    lines.push(`\nRE-ENGAGEMENT: User hasn't chatted in ${ctx.tier6_engagement.daysSinceLastChat} days. Welcome them back warmly before diving into topics.`);
  }

  // Mood Pulse
  if (ctx.tier1_mood_pulse && ctx.tier1_mood_pulse.avg !== null) {
    const mp = ctx.tier1_mood_pulse;
    const label = MOOD_LABELS[mp.latestScore] || 'unknown';
    lines.push(`\nMOOD PULSE:`);
    lines.push(`- Last score: ${mp.latestScore}/5 (${label})`);
    lines.push(`- Trend: ${mp.trend}`);
    lines.push(`- 7-day average: ${mp.avg}/5 (${mp.count} logs)`);
    if (mp.latestNote) lines.push(`- Recent mood note: "${scrubPii(mp.latestNote)}"`);
    if (mp.latestReasons?.length) lines.push(`- Triggers: ${mp.latestReasons.join(', ')}`);
  }

  // Journal Themes
  if (ctx.tier3_journal?.themes?.length) {
    lines.push(`\nJOURNAL THEMES (recent private reflections):`);
    ctx.tier3_journal.themes.forEach((t, i) => {
      const text = t.insight || t.snippet || `${t.sentiment} sentiment, emotions: ${t.emotions.join(', ')}`;
      lines.push(`- ${i + 1}. ${text}`);
    });
  }

  // Assessment
  if (ctx.tier2_clinical && ctx.tier2_clinical.level !== 'none') {
    lines.push(`\nASSESSMENT:`);
    lines.push(`- Severity: ${ctx.tier2_clinical.severity}`);
    lines.push(`- Signals: ${ctx.tier2_clinical.signals.join(', ')}`);
  }

  // Recent Chat Topics (from forum footprint)
  if (ctx.tier4_forum?.length) {
    const topics = ctx.tier4_forum.map(f => f.psychologicalTheme).join(', ');
    lines.push(`\nRECENT FORUM TOPICS: ${topics}`);
  }

  // Engagement signals
  if (ctx.tier6_engagement) {
    const eng = ctx.tier6_engagement;
    if (eng.chatMessageCount > 0) {
      lines.push(`- Total chat messages: ${eng.chatMessageCount}`);
    }
    if (eng.hasCrisisInWeek) {
      lines.push(`- ⚠ Crisis signal flagged in last 7 days`);
    }
  }

  // Current Session
  if (ctx.tier6_engagement?.activeModule) {
    lines.push(`\nCURRENT SESSION:`);
    lines.push(`- Active module: ${ctx.tier6_engagement.activeModule}`);
    if (ctx.tier6_engagement.timeOnPage) {
      lines.push(`- Time on page: ${ctx.tier6_engagement.timeOnPage}s`);
    }
  }

  // Wellness / Gamification
  if (ctx.tier0_identity) {
    const id = ctx.tier0_identity;
    if (id.currentStreak > 0 || id.points > 0) {
      lines.push(`\nWELLNESS PROGRESS:`);
      lines.push(`- Streak: ${id.currentStreak} days | XP: ${id.points} | Badges: ${id.badgeCount}`);
    }
  }

  // Long-term memory (compressed)
  const narrative = ctx.tier7_narrative;
  if (narrative?.coreMemory || narrative?.narrativeSummary) {
    lines.push(`\nLONG-TERM MEMORY (compressed):`);
    if (narrative.coreMemory) lines.push(scrubPii(narrative.coreMemory));
    else if (narrative.narrativeSummary) lines.push(scrubPii(narrative.narrativeSummary));
  }

  return lines.join('\n');
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   GET /api/context/live/:userId
   Full Holistic Context aggregation
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
router.get('/live/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { activeModule, timeOnPage } = req.query;
    const sevenDaysAgo = new Date(Date.now() - SEVEN_DAYS_MS);

    // ── Massive concurrent query block ──────────────────────────────
    const [
      userResult,
      moodsResult,
      quizzesResult,
      journalsResult,
      upcomingApptResult,
      completedApptResult,
      latestChatResult,
      forumPostsResult,
      unreadMsgResult,
      unreadNotifResult,
    ] = await Promise.allSettled([
      User.findById(userId).populate('department', 'name').lean(),
      MoodEntry.find({ userId, date: { $gte: sevenDaysAgo } }).sort({ date: 1 }).lean(),
      QuizResult.find({ userId }).sort({ date: -1 }).limit(5).lean(),
      JournalEntry.find({ userId, date: { $gte: sevenDaysAgo } }).sort({ date: -1 }).limit(3).lean(),
      Appointment.findOne({ studentId: userId, date: { $gte: new Date() }, status: { $in: ['pending', 'confirmed'] } }).sort({ date: 1 }).lean(),
      Appointment.countDocuments({ studentId: userId, status: 'completed' }),
      ChatHistory.findOne({ userId }).sort({ lastUpdated: -1 }).lean(),
      ForumPost.find({ authorId: userId }).sort({ date: -1 }).limit(5).lean(),
      Message.countDocuments({ senderId: { $ne: userId }, isRead: false }),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    // Safely extract results
    const user = userResult.status === 'fulfilled' ? userResult.value : null;
    const moods = moodsResult.status === 'fulfilled' ? moodsResult.value : [];
    const quizzes = quizzesResult.status === 'fulfilled' ? quizzesResult.value : [];
    const journals = journalsResult.status === 'fulfilled' ? journalsResult.value : [];
    const upcomingAppt = upcomingApptResult.status === 'fulfilled' ? upcomingApptResult.value : null;
    const completedApptCount = completedApptResult.status === 'fulfilled' ? completedApptResult.value : 0;
    const latestChat = latestChatResult.status === 'fulfilled' ? latestChatResult.value : null;
    const forumPosts = forumPostsResult.status === 'fulfilled' ? forumPostsResult.value : [];
    const unreadMessages = unreadMsgResult.status === 'fulfilled' ? unreadMsgResult.value : 0;
    const unreadNotifications = unreadNotifResult.status === 'fulfilled' ? unreadNotifResult.value : 0;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Compute days since last chat (re-engagement detection)
    let daysSinceLastChat = null;
    let chatMessageCount = 0;
    if (latestChat) {
      const lastChatDate = latestChat.lastUpdated || latestChat.createdAt;
      if (lastChatDate) {
        daysSinceLastChat = Math.floor((Date.now() - new Date(lastChatDate).getTime()) / (24 * 60 * 60 * 1000));
      }
      chatMessageCount = latestChat.messages?.length || 0;
    }

    // Check if crisis was flagged in last 7 days (from mood notes or journal)
    const hasCrisisInWeek = moods.some(m => {
      const note = (m.note || '').toLowerCase();
      return note.includes('hopeless') || note.includes('suicid') || note.includes('end it');
    }) || journals.some(j => {
      const content = (j.content || '').toLowerCase();
      return content.includes('hopeless') || content.includes('suicid') || content.includes('end it') || content.includes('want to die');
    });

    // ── Assemble context ────────────────────────────────────────────
    const holisticContext = {
      tier0_identity: {
        name: user.name,
        programType: user.programType,
        academicYear: user.academicYear,
        semester: user.semester,
        department: user.department?.name || null,
        currentStreak: user.currentStreak || 0,
        points: user.points || 0,
        badgeCount: (user.badges || []).length,
      },

      tier1_mood_pulse: analyzeMoodPulse(moods),

      tier2_clinical: computeClinicalRisk(quizzes),

      tier3_journal: extractJournalThemes(journals),

      tier4_forum: mapForumFootprint(forumPosts),

      tier5_appointments: {
        upcoming: upcomingAppt ? { date: upcomingAppt.date, status: upcomingAppt.status } : null,
        completedCount: completedApptCount,
      },

      tier6_engagement: {
        unreadMessages,
        unreadNotifications,
        lastChatTimestamp: latestChat?.lastUpdated || null,
        daysSinceLastChat,
        chatMessageCount,
        hasCrisisInWeek,
        activeModule: activeModule || null,
        timeOnPage: timeOnPage ? parseInt(timeOnPage, 10) : null,
      },

      tier7_narrative: {
        coreMemory: user.coreMemory || null,
        narrativeSummary: user.narrativeSummary || null,
      },
    };

    // Generate the prompt-ready text block
    holisticContext.promptBlock = contextToPromptBlock(holisticContext);

    res.json(holisticContext);
  } catch (err) {
    console.error('Error fetching holistic context:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
