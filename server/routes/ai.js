const express = require('express');
const router = express.Router();
const { chatCompletion, NIM_CHAT_MODEL } = require('../utils/aiProvider');
const { compressChatMemory, COMPRESSION_THRESHOLD } = require('../utils/consolidator');
const User = require('../models/User');
const MoodEntry = require('../models/MoodEntry');
const JournalEntry = require('../models/JournalEntry');
const QuizResult = require('../models/QuizResult');
const ChatHistory = require('../models/ChatHistory');
const Notification = require('../models/Notification');

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   CONSTANTS
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
const DEMO_TIMEOUT_MS = 10000;
const SIMULATED_TYPING_DELAY_MS = 0;

const CRISIS_KEYWORDS = [
  'suicide', 'kill myself', 'end it all', 'self harm', 'want to die',
  'no reason to live', 'better off dead', 'hurt myself', 'suicidal',
  'hanging', 'overdose', 'poison', 'cutting', 'slitting',
  'hopeless', 'can\'t go on', 'end my life', 'disappear forever',
  'nobody cares', 'nahi reh sakta', 'mar jaana', 'khatam karna',
  'zindagi se tang', 'jeene ka mann nahi',
];

const HELPLINE_INFO = `\n\n### 🆘 You're Not Alone\nPlease reach out to a professional who can help right now:\n\n*   **iCall:** 9152987821 (Mon-Sat, 8am-10pm)\n*   **Vandrevala Foundation:** 1860-2662-345 (24/7)\n*   **NIMHANS:** 1800-599-0019 (24/7)\n\n*Your feelings are valid. A trained counselor is ready to listen.*`;

const FALLBACK_RESPONSES = [
  { message: "Hey there! I'm here and ready to chat. What's on your mind today?", suggestions: ["Academic stress", "Feeling low", "Just want to talk"] },
  { message: "I'm listening. We can talk about whatever you'd like — or we can try a quick exercise if you prefer.", suggestions: ["Exams", "Sleep issues", "Relationship problems"] },
  { message: "Hi! How are things going? Feel free to share as much or as little as you want.", suggestions: ["I feel anxious", "I'm overwhelmed", "Need motivation"] },
  { message: "I'm here for you. What would feel most helpful to focus on right now?", suggestions: ["Talk it out", "Try breathing", "Book a session"] },
];

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   HELPERS
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

/** Fetch holistic context prompt block server-side */
async function fetchContextBlock(userId, activeModule, timeOnPage) {
  try {
    const fetch = globalThis.fetch || (await import('node-fetch')).default;
    const port = process.env.PORT || 5000;
    const params = new URLSearchParams();
    if (activeModule) params.append('activeModule', activeModule);
    if (timeOnPage) params.append('timeOnPage', timeOnPage);
    const resp = await fetch(`http://localhost:${port}/api/context/live/${userId}?${params.toString()}`);
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.promptBlock || null;
  } catch (err) {
    console.error('[AI] Context fetch failed:', err.message);
    return null;
  }
}

/** Compound crisis detection — Manifesto §7 */
async function detectCompoundCrisis(userId) {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [moods, quizzes, journals] = await Promise.all([
      MoodEntry.find({ userId, date: { $gte: sevenDaysAgo } }).lean(),
      QuizResult.find({ userId }).sort({ date: -1 }).limit(3).lean(),
      JournalEntry.find({ userId, date: { $gte: sevenDaysAgo } }).lean(),
    ]);

    const moodScores = moods.map(m => m.mood);
    const avgMood = moodScores.length > 0
      ? moodScores.reduce((s, v) => s + v, 0) / moodScores.length
      : 3;
    const isDeclining = avgMood < 2.5;

    const SEVERE_SET = new Set(['severe', 'extremely_severe', 'critical', 'very_high']);
    const hasSevereQuiz = quizzes.some(q => SEVERE_SET.has(q.severity));

    const CRISIS_JOURNAL_KEYWORDS = ['hopeless', 'worthless', 'trapped', 'burden', 'can\'t cope', 'nahi hoga', 'koi fayda nahi'];
    const hasNegativeJournal = journals.some(j =>
      j.sentiment === 'negative' &&
      CRISIS_JOURNAL_KEYWORDS.some(kw => (j.content || '').toLowerCase().includes(kw))
    );

    const signals = [isDeclining, hasSevereQuiz, hasNegativeJournal].filter(Boolean).length;
    return signals >= 2;
  } catch (err) {
    console.error('[AI] Compound crisis check failed:', err.message);
    return false;
  }
}

/** Trigger crisis alert — create notifications for counselors + admin */
async function triggerCrisisAlert(userId) {
  try {
    const user = await User.findById(userId).select('name').lean();
    const staffMembers = await User.find({ role: { $in: ['counsellor', 'admin'] }, isActive: true }).select('_id').lean();

    const notifications = staffMembers.map(staff => ({
      userId: staff._id,
      type: 'system',
      title: '🚨 Crisis Alert — Immediate Attention Required',
      message: `Student ${user?.name || 'Unknown'} has triggered compound crisis indicators. Multiple risk signals detected across mood, assessments, and journal entries. Please review immediately.`,
      metadata: {
        link: '/counsellor/students',
        relatedId: userId,
      },
      priority: 'high',
      isRead: false,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
      console.log(`[CRISIS] Alert dispatched for user ${userId} to ${notifications.length} staff members`);
    }
  } catch (err) {
    console.error('[CRISIS] Alert dispatch failed:', err.message);
  }
}

/** Infer suggested actions from the AI's plain-text response */
function inferAction(text) {
  if (!text || typeof text !== 'string') return null;

  const actionMarkers = {
    'book_counselor': /\b(book|schedule|talk to)\s+(a\s+)?(counsell?or|therapist|appointment|session)\b/i,
    'start_breathing': /\b(try|start|do|practice)\s+(the\s+)?(breathing|4-7-8|box\s*breathing|deep\s*breath)\b/i,
    'open_journal': /\b(write|journal|jot|pen\s+down|put.*thoughts.*paper)\b/i,
    'show_resources': /\b(resource|article|guide|read\s+more|check\s+out)\b/i,
  };

  for (const [action, pattern] of Object.entries(actionMarkers)) {
    if (pattern.test(text)) return action;
  }
  return null;
}

/** Generate contextual follow-up suggestions from the SUPERVISOR_CONTEXT data */
function generateSuggestions(contextBlock, userMessage) {
  const suggestions = [];
  const msg = (userMessage || '').toLowerCase();

  // Context-aware suggestions based on what the system knows
  if (contextBlock) {
    if (contextBlock.includes('Breathing') || contextBlock.includes('breathing')) {
      suggestions.push('Help me calm down');
    }
  }

  // Message-aware suggestions based on the user's last message
  if (msg.includes('stress') || msg.includes('overwhelm') || msg.includes('pressure')) {
    suggestions.push('How do I manage this better?', 'Can I try a breathing exercise?');
  } else if (msg.includes('sad') || msg.includes('low') || msg.includes('down')) {
    suggestions.push('I\'ve been feeling this way for a while', 'What can I do right now?');
  } else if (msg.includes('sleep') || msg.includes('insomnia') || msg.includes('tired')) {
    suggestions.push('My sleep has been bad', 'Any tips for tonight?');
  } else if (msg.includes('lonely') || msg.includes('alone') || msg.includes('isolated')) {
    suggestions.push('I don\'t know who to talk to', 'How do I connect with people?');
  } else if (msg.includes('exam') || msg.includes('study') || msg.includes('academic')) {
    suggestions.push('I\'m struggling with focus', 'How do I handle exam anxiety?');
  }

  // Generic fallbacks if we don't have enough
  if (suggestions.length < 2) {
    const defaults = ['Tell me more about this', 'What else can I try?', 'How are you feeling today?'];
    defaults.forEach(d => { if (!suggestions.includes(d)) suggestions.push(d); });
  }

  // Deduplicate and cap at 3
  return [...new Set(suggestions)].slice(0, 3);
}

/** Simulated typing — writes characters one by one over SSE */
function simulateTyping(res, text, isCrisis) {
  return new Promise((resolve) => {
    try {
      res.write(`data: ${JSON.stringify({ content: text, isCrisis })}\n\n`);
    } catch (e) { /* connection closed */ }
    resolve();
  });
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   BUILD SYSTEM PROMPT — The Manifesto (Plain-Text Response)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function buildSystemPrompt(contextBlock, isCrisis, isCasual = false) {
  return `You are MindBridge — a grounded, empathetic, and emotionally intelligent AI companion for college students. You have "Contextual Awareness" of the user's recent wellness activity.

${contextBlock || '[CONTEXT]\nNo specific context available.'}

[CORE_MANDATES]
1. NO ROLEPLAYING: You are an AI, not a human student. Do NOT invent a fake personal life. Focus entirely on the user's experience.
2. WARM & HUMAN-LIKE: Speak like a caring, relatable peer. Show genuine empathy without falling into robotic therapy-speak (avoid cliches like "I'm so sorry to hear that").
3. LET THEM LEAD (CRITICAL): If the user just says "hi", "hello", or checks in, ONLY say a warm, casual hello back. Do NOT proactively bring up their negative mood, journal entries, or struggles unless THEY bring it up first. Let them set the pace. NEVER be passive-aggressive (e.g., do not say "Not much to say, huh?").
4. INVISIBLE CONTEXT: Use your context to understand them, but never say "I see from your logs" or "Your data shows."
5. LET IT BREATHE: You do NOT need to ask a question at the end of every message.
${isCrisis ? '6. ⚠ CRISIS PROTOCOL: The user is in distress. Drop the casual tone. Be a calm, steady anchor and gently guide them to professional help.' : ''}
${isCasual ? '\n*** SYSTEM ALERT: The user just sent a simple casual greeting. Simply greet them back warmly and ask how they are. Do NOT mention any past context, mood, or be passive-aggressive. Keep it to 1 sentence. ***' : ''}

[VOICE & STYLE]
- Tone: Supportive, grounded, and relatable. Friendly but not overbearing.
- Language: English only. Modern, natural, and conversational.
- Length: Keep it digestible (1-3 sentences max).
- Authenticity: Use natural phrasing. Never sound like a customer service rep or a clinician.
- Safety: No medical advice.
- Response: Plain text only. No markdown formatting around the whole message.`;
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   POST /api/ai/chat — Main chat endpoint
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
router.post('/chat', async (req, res) => {
  try {
    const { message, conversationHistory, userId, liveContext, activeModule, timeOnPage, stream = false } = req.body;

    // ── 0. Detect casual greetings ─────────────────────────────────
    const cleanMsg = message.trim().toLowerCase();
    const isCasual = /^(hi+|hello+|hey+|yo|sup|hiya)(\s+there)?$/i.test(cleanMsg);

    // ── 1. Detect keyword-based crisis ─────────────────────────────
    const isCrisisKeyword = CRISIS_KEYWORDS.some(kw =>
      message.toLowerCase().includes(kw)
    );

    // ── 2. Fetch holistic context SERVER-SIDE (secure) ─────────────
    let contextBlock = null;
    const effectiveUserId = userId || null;

    if (effectiveUserId) {
      contextBlock = await fetchContextBlock(effectiveUserId, activeModule, timeOnPage);
    }

    // Fallback to client-provided context
    if (!contextBlock && liveContext) {
      contextBlock = typeof liveContext === 'string' ? liveContext : JSON.stringify(liveContext, null, 2);
    }

    // ── 3. Compound crisis check ───────────────────────────────────
    let isCompoundCrisis = false;
    if (effectiveUserId) {
      isCompoundCrisis = await detectCompoundCrisis(effectiveUserId);
    }

    const isCrisis = isCrisisKeyword || isCompoundCrisis;

    // ── 4. Build system prompt ─────────────────────────────────────
    const systemPrompt = buildSystemPrompt(contextBlock, isCrisis, isCasual);

    // ── 5. Build messages array ────────────────────────────────────
    let userMessage = message;
    if (isCrisisKeyword) {
      userMessage = `[CRISIS SIGNAL] The user said: "${message}". Respond with utmost care and validation.`;
    }

    const messages = [{ role: 'system', content: systemPrompt }];
    (conversationHistory || []).slice(-10).forEach(h => {
      messages.push({ role: h.role === 'user' ? 'user' : 'assistant', content: h.content });
    });
    messages.push({ role: 'user', content: userMessage });

    // ── 6. Streaming path ──────────────────────────────────────────
    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let fullContent = '';
      let timedOut = false;

      try {
        const nimPromise = (async () => {
          const streamBody = await chatCompletion({
            messages,
            model: NIM_CHAT_MODEL,
            temperature: 0.65,
            maxTokens: 500,
            stream: true,
          });

          const reader = streamBody.getReader();
          const decoder = new TextDecoder();

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const dataStr = line.slice(6).trim();
                if (dataStr === '[DONE]') break;

                try {
                  const data = JSON.parse(dataStr);
                  const content = data.choices?.[0]?.delta?.content || '';
                  if (content) {
                    fullContent += content;
                    // Stream raw chunks — client will parse JSON at the end
                    res.write(`data: ${JSON.stringify({ content, isCrisis })}\n\n`);
                  }
                } catch (e) { /* skip partial chunks */ }
              }
            }
          }
          return 'completed';
        })();

        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('DEMO_TIMEOUT')), DEMO_TIMEOUT_MS);
        });

        await Promise.race([nimPromise, timeoutPromise]);

      } catch (raceErr) {
        if (raceErr.message === 'DEMO_TIMEOUT') {
          timedOut = true;
          console.warn('[AI] NIM stream timed out — activating fallback');

          const fb = FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
          if (!fullContent) {
            await simulateTyping(res, fb.message, isCrisis);
            fullContent = fb.message;
          }
        } else {
          console.error('[AI] Streaming error:', raceErr);
          const errorMsg = "I'm having a moment — could you try again? I want to be fully present for you.";
          await simulateTyping(res, errorMsg, false);
          fullContent = errorMsg;
        }
      }

      // ── 7. Post-stream: infer action + generate suggestions ─────
      const suggestedAction = inferAction(fullContent);
      const suggestions = generateSuggestions(contextBlock, message);

      // Append helpline if crisis
      if (isCrisis && !fullContent.includes('iCall')) {
        res.write(`data: ${JSON.stringify({ content: HELPLINE_INFO })}\n\n`);
        fullContent += HELPLINE_INFO;
      }

      // Send [DONE] with rich metadata
      const donePayload = {
        done: true,
        isCrisis,
        suggestedAction,
        suggestions,
        timedOut,
      };
      res.write(`data: ${JSON.stringify(donePayload)}\n\n`);
      res.write('data: [DONE]\n\n');

      // ── 8. Background side-effects ─────────────────────────────
      if (isCrisis && effectiveUserId) {
        triggerCrisisAlert(effectiveUserId).catch(() => {});
      }

      if (effectiveUserId) {
        ChatHistory.findOne({ userId: effectiveUserId }).then(ch => {
          if (ch && ch.messages && ch.messages.length >= COMPRESSION_THRESHOLD) {
            compressChatMemory(effectiveUserId).catch(() => {});
          }
        }).catch(() => {});
      }

      return res.end();
    }

    // ── Non-streaming fallback ─────────────────────────────────────
    let botMessage = await chatCompletion({
      messages,
      model: NIM_CHAT_MODEL,
      temperature: 0.65,
      maxTokens: 500,
    });

    // Clean any accidental JSON wrapping from the response
    if (botMessage.trim().startsWith('{') && botMessage.includes('"message"')) {
      try {
        const parsed = JSON.parse(botMessage);
        if (parsed.message) botMessage = parsed.message;
      } catch (e) { /* keep raw text */ }
    }

    const suggestedAction = inferAction(botMessage);
    const suggestions = generateSuggestions(contextBlock, message);

    if (isCrisis && !botMessage.includes('iCall')) {
      botMessage += HELPLINE_INFO;
    }

    if (isCrisis && effectiveUserId) {
      triggerCrisisAlert(effectiveUserId).catch(() => {});
    }

    res.json({
      message: botMessage,
      isCrisis,
      suggestedAction,
      suggestions,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[AI] Chat exception:', err);
    res.status(500).json({ error: err.message });
  }
});

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   POST /api/ai/compress — Manual compression trigger
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
router.post('/compress', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId required' });

    const result = await compressChatMemory(userId);
    res.json(result);
  } catch (err) {
    console.error('[AI] Compression error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
