const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

app.use('/api/users', require('./routes/users'));
app.use('/api/mood', require('./routes/mood'));
app.use('/api/quiz', require('./routes/quiz'));
app.use('/api/journal', require('./routes/journal'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/forum', require('./routes/forum'));
app.use('/api/resources', require('./routes/resources'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/admin/users', require('./routes/adminUsers'));
app.use('/api/admin/resources', require('./routes/adminResources'));
app.use('/api/admin/moderation', require('./routes/adminModeration'));
app.use('/api/admin/alerts', require('./routes/adminAlerts'));
app.use('/api/admin/counsellors', require('./routes/adminCounsellors'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/availability', require('./routes/availability'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/chat-history', require('./routes/chatHistory'));
app.use('/api/badges', require('./routes/badges'));
app.use('/api/insights', require('./routes/insights'));
app.use('/api/admin/academic', require('./routes/adminAcademic'));
app.use('/api/students', require('./routes/studentAcademic'));
app.use('/api/counsellor/students', require('./routes/counsellorStudents'));
app.use('/api/context', require('./routes/context'));

app.get('/', (req, res) => {
  res.json({ message: 'MindBridge API Running', status: 'healthy' });
});

/* ── Daily Consolidation Scheduler ─────────────────────────────── */
const { runDailyConsolidation } = require('./utils/consolidator');
const CONSOLIDATION_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Initial run 30s after boot (let DB warm up)
setTimeout(() => {
  runDailyConsolidation().catch(err =>
    console.error('[Scheduler] Initial consolidation failed:', err.message)
  );
}, 30000);

// Then every 24 hours
setInterval(() => {
  runDailyConsolidation().catch(err =>
    console.error('[Scheduler] Consolidation cycle failed:', err.message)
  );
}, CONSOLIDATION_INTERVAL_MS);

app.listen(process.env.PORT || 5000, () => {
  console.log(`🚀 MindBridge Server running on port ${process.env.PORT || 5000}`);
});