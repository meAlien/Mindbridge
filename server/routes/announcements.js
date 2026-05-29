const express = require("express");
const router = express.Router();
const Announcement = require("../models/Announcement");
const User = require("../models/User");
const Notification = require("../models/Notification");

router.get("/", async (req, res) => {
  try {
    const announcements = await Announcement.find({ isActive: true })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });
    res.json(announcements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { title, content, priority, createdBy } = req.body;
    const announcement = new Announcement({
      title,
      content,
      priority,
      createdBy,
    });
    await announcement.save();

    // Notify active non-admin users so announcements appear in their notification center.
    const recipients = await User.find({
      isActive: true,
      role: { $ne: "admin" },
    }).select("_id");
    if (recipients.length > 0) {
      await Notification.insertMany(
        recipients.map((u) => ({
          userId: u._id,
          type: "announcement",
          title,
          message: content,
          priority: priority === "high" ? "high" : "medium",
          metadata: { link: "/dashboard" },
        })),
      );
    }

    res.status(201).json(announcement);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await Announcement.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: "Announcement hidden" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
