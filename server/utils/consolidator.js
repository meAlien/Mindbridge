const User = require('../models/User');
const MoodEntry = require('../models/MoodEntry');
const JournalEntry = require('../models/JournalEntry');
const QuizResult = require('../models/QuizResult');
const ForumPost = require('../models/ForumPost');
const ChatHistory = require('../models/ChatHistory');
const Appointment = require('../models/Appointment');
const { chatCompletion, NIM_TASK_MODEL } = require('./aiProvider');

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   CHAT MEMORY COMPRESSION
   Triggered when uncompressed messages exceed threshold (30).
   Merges them into a rolling 3rd-person clinical profile.
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
const COMPRESSION_THRESHOLD = 30;

async function compressChatMemory(userId) {
  try {
    const chatHistory = await ChatHistory.findOne({ userId });
    if (!chatHistory || !chatHistory.messages || chatHistory.messages.length < COMPRESSION_THRESHOLD) {
      return { compressed: false, reason: 'Below threshold' };
    }

    const user = await User.findById(userId);
    if (!user) return { compressed: false, reason: 'User not found' };

    // Take the oldest block (all except trailing 5)
    const messagesToCompress = chatHistory.messages.slice(0, -5);
    const trailingMessages = chatHistory.messages.slice(-5);

    // Build transcript for the LLM
    const transcript = messagesToCompress.map(m =>
      `[${m.role.toUpperCase()}]: ${m.content}`
    ).join('\n');

    const existingMemory = user.coreMemory || '';

    const systemPrompt = `You are the Memory Consolidator for a mental health companion bot.

Your task: Read the conversation transcript below and merge it with any existing memory summary into a single, updated 3rd-person psychological profile of the user.

RULES:
- Write in 3rd person (e.g., "The user has been struggling with...")
- Maximum 4 sentences
- Focus on: recurring themes, emotional patterns, coping strategies, risk factors, progress
- Preserve critical details from the existing memory — don't "smooth out" important context
- Do NOT include greetings, pleasantries, or bot instructions
- Be clinically precise but empathetic

${existingMemory ? `EXISTING MEMORY:\n${existingMemory}\n` : ''}`;

    const narrative = await chatCompletion({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `NEW CONVERSATION TRANSCRIPT:\n${transcript}` },
      ],
      model: NIM_TASK_MODEL,
      temperature: 0.2,
      maxTokens: 200,
    });

    // Save compressed memory to User
    user.coreMemory = narrative;
    await user.save();

    // Trim chat history to only trailing messages
    chatHistory.messages = trailingMessages;
    await chatHistory.save();

    console.log(`[Consolidator] Compressed ${messagesToCompress.length} messages for ${user.name}`);
    return { compressed: true, messageCount: messagesToCompress.length };
  } catch (err) {
    console.error('[Consolidator] Chat compression failed:', err.message);
    return { compressed: false, reason: err.message };
  }
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   DAILY NARRATIVE CONSOLIDATION
   Runs periodically. Compresses all daily signals into a dense
   narrative summary stored on User.narrativeSummary.
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
async function runDailyConsolidation() {
  console.log('[Consolidator] Starting daily narrative consolidation...');
  try {
    const students = await User.find({ role: 'student', isActive: true });
    let processed = 0;

    for (const student of students) {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      // Fetch all recent signals in parallel
      const [recentMoods, recentJournals, recentQuizzes, recentForumPosts, recentAppts] =
        await Promise.all([
          MoodEntry.find({ userId: student._id, date: { $gte: oneDayAgo } }).lean(),
          JournalEntry.find({ userId: student._id, date: { $gte: oneDayAgo } }).lean(),
          QuizResult.find({ userId: student._id, date: { $gte: oneDayAgo } }).lean(),
          ForumPost.find({ authorId: student._id, date: { $gte: oneDayAgo } }).lean(),
          Appointment.find({ studentId: student._id, date: { $gte: oneDayAgo }, status: 'completed' }).lean(),
        ]);

      // Skip if no new data
      const totalSignals = recentMoods.length + recentJournals.length + recentQuizzes.length +
        recentForumPosts.length + recentAppts.length;
      if (totalSignals === 0) continue;

      // Build rich context for the LLM
      const contextParts = [];
      if (recentMoods.length > 0) {
        contextParts.push(`Moods: ${recentMoods.map(m =>
          `Score ${m.mood}/5 (reasons: ${(m.reasonTags || []).join(', ') || 'none'})`
        ).join(' | ')}`);
      }
      if (recentJournals.length > 0) {
        contextParts.push(`Journal: ${recentJournals.map(j =>
          `Sentiment: ${j.sentiment}, Emotions: ${(j.emotions || []).join(', ')}${j.insight ? `, Insight: ${j.insight}` : ''}`
        ).join(' | ')}`);
      }
      if (recentQuizzes.length > 0) {
        contextParts.push(`Assessments: ${recentQuizzes.map(q =>
          `${q.quizType}: ${q.severity} (score ${q.score})`
        ).join(' | ')}`);
      }
      if (recentForumPosts.length > 0) {
        contextParts.push(`Forum topics: ${recentForumPosts.map(p => p.category).join(', ')}`);
      }
      if (recentAppts.length > 0) {
        contextParts.push(`Completed ${recentAppts.length} counseling session(s)`);
      }

      const systemPrompt = `You are the Daily Narrative Consolidator.
Read the following daily activity logs and output a SINGLE short paragraph (max 3 sentences).
Focus on: psychological themes, struggles, improvements, and risk factors.
Do NOT list raw data. Write in 3rd person.
${student.narrativeSummary ? `\nPREVIOUS NARRATIVE (update, don't replace entirely):\n${student.narrativeSummary}` : ''}`;

      try {
        const narrative = await chatCompletion({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `User: ${student.name}\n${contextParts.join('\n')}` },
          ],
          model: NIM_TASK_MODEL,
          temperature: 0.25,
          maxTokens: 150,
        });

        student.narrativeSummary = narrative;
        await student.save();
        processed++;
        console.log(`[Consolidator] ✓ ${student.name}: ${narrative.substring(0, 80)}...`);
      } catch (aiErr) {
        console.error(`[Consolidator] ✗ Failed for ${student.name}:`, aiErr.message);
      }
    }

    console.log(`[Consolidator] Daily consolidation complete. Processed: ${processed}/${students.length}`);
  } catch (err) {
    console.error('[Consolidator] Fatal error:', err);
  }
}

module.exports = {
  compressChatMemory,
  runDailyConsolidation,
  COMPRESSION_THRESHOLD,
};
