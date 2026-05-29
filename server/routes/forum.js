const express = require("express");
const router = express.Router();
const ForumPost = require("../models/ForumPost");
const ModerationLog = require("../models/ModerationLog");
const { chatJSON, NIM_TASK_MODEL } = require("../utils/aiProvider");

router.get("/posts", async (req, res) => {
  try {
    const { category, search, authorId } = req.query;
    let query = { reported: false };

    if (category && category !== "all") {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { content: { $regex: search, $options: "i" } },
        { authorName: { $regex: search, $options: "i" } },
      ];
    }

    if (authorId) {
      query.authorId = authorId;
    }

    const posts = await ForumPost.find(query)
      .sort({ isPinned: -1, date: -1 })
      .limit(50);
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/posts", async (req, res) => {
  try {
    const { authorId, isAnonymous, authorName, content, category } = req.body;

    const systemPrompt = `You are a content moderation engine for a student mental-health forum.
Respond with ONLY a single valid JSON object — no prose, no markdown.
Schema:
{
  "isToxic": boolean,
  "isCrisis": boolean,
  "isSpam": boolean,
  "isAppropriate": boolean,
  "reason": string
}`;

    let isCrisis = false;
    let aiReason = "";

    try {
      const { ok, data: modResult } = await chatJSON({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Analyze this forum post:\n"${content}"` },
        ],
        model: NIM_TASK_MODEL,
        temperature: 0.1,
        maxTokens: 256,
      });

      if (ok && modResult) {
        isCrisis = Boolean(modResult.isCrisis);
        if (
          modResult.isToxic ||
          modResult.isSpam ||
          modResult.isCrisis ||
          modResult.isAppropriate === false
        ) {
          aiReason =
            modResult.reason || "AI flagged content for moderation review";
        }
      }
    } catch (apiErr) {
      console.log("Moderation AI error:", apiErr.message);
    }

    const post = new ForumPost({
      authorId,
      isAnonymous,
      authorName: isAnonymous ? "Anonymous" : authorName,
      content,
      crisisAlert: isCrisis,
      category: category || "general",
      reported: Boolean(aiReason),
      moderationStatus: aiReason ? "pending_review" : "approved",
      reports: aiReason
        ? [
            {
              reason: isCrisis ? "self-harm" : "other",
              details: aiReason,
              source: "ai",
            },
          ]
        : [],
    });

    await post.save();
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/report/:postId", async (req, res) => {
  try {
    const { reporterId, reason, details } = req.body;
    const allowedReasons = [
      "spam",
      "harassment",
      "hate",
      "self-harm",
      "misinformation",
      "other",
    ];
    const normalizedReason = allowedReasons.includes(reason) ? reason : "other";

    const post = await ForumPost.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    post.reported = true;
    post.moderationStatus = "pending_review";
    post.reports.push({
      reportedBy: reporterId || null,
      reason: normalizedReason,
      details: details || "",
      source: "user",
    });
    await post.save();

    await ModerationLog.create({
      postId: post._id,
      postAuthorId: post.authorId,
      moderatorId: reporterId || null,
      action: "report",
      reason: normalizedReason,
      details: details || "",
    });

    res.json({ message: "Post reported successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/reply/:postId", async (req, res) => {
  try {
    const { authorId, isAnonymous, authorName, content } = req.body;

    const post = await ForumPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });

    post.replies.push({
      authorId,
      isAnonymous,
      authorName: isAnonymous ? "Anonymous" : authorName,
      content,
    });

    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/upvote/:postId", async (req, res) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(
      req.params.postId,
      { $inc: { upvotes: 1 } },
      { new: true },
    );
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
