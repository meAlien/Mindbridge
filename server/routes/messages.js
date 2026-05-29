const express = require("express");
const router = express.Router();
const Message = require("../models/Message");

router.get("/conversation/:appointmentId", async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const Appointment = require("../models/Appointment");
    const appointment = await Appointment.findById(appointmentId);

    if (!appointment || !["confirmed", "completed"].includes(appointment.status)) {
      return res.status(403).json({ error: "Access denied. Appointment not confirmed." });
    }

    const messages = await Message.getConversation(appointmentId);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.query;

    const unreadMessages = await Message.getUnreadByRole(userId, role);
    res.json(unreadMessages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/conversations/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const Appointment = require("../models/Appointment");

    const appointments = await Appointment.find({
      $or: [{ studentId: userId }, { counsellorId: userId }],
      status: { $in: ["confirmed", "completed"] },
    })
      .populate("studentId", "name email")
      .populate("counsellorId", "name email");

    const conversations = await Promise.all(
      appointments.map(async (apt) => {
        const lastMessage = await Message.findOne({ appointmentId: apt._id })
          .sort({ createdAt: -1 })
          .populate("senderId", "name");

        const unreadCount = await Message.countDocuments({
          appointmentId: apt._id,
          senderId: { $ne: userId },
          isRead: false,
        });

        return {
          appointmentId: apt._id,
          student: apt.studentId,
          counsellor: apt.counsellorId,
          lastMessage,
          unreadCount,
          completedAt: apt.updatedAt,
        };
      }),
    );

    conversations.sort((a, b) => {
      if (!a.lastMessage && !b.lastMessage) return 0;
      if (!a.lastMessage) return 1;
      if (!b.lastMessage) return -1;
      return (
        new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt)
      );
    });

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { appointmentId, senderId, senderRole, content } = req.body;

    if (!appointmentId || !senderId || !senderRole || !content) {
      return res
        .status(400)
        .json({
          error:
            "appointmentId, senderId, senderRole, and content are required",
        });
    }

    const message = await Message.create({
      appointmentId,
      senderId,
      senderRole,
      content,
    });
    await message.populate("senderId", "name role");

    const Notification = require("../models/Notification");
    const Appointment = require("../models/Appointment");
    const appointment = await Appointment.findById(appointmentId);

    if (!appointment || !["confirmed", "completed"].includes(appointment.status)) {
      return res.status(403).json({ error: "Access denied. Chat is only available for accepted appointments." });
    }

    let recipientId;
    if (senderRole === "counsellor") {
      recipientId = appointment.studentId;
    } else {
      recipientId = appointment.counsellorId;
    }

    await Notification.createNotification(
      recipientId,
      "message",
      "New message from your session",
      content.substring(0, 100),
      {
        metadata: {
          relatedId: appointmentId,
          link: `/messages/${appointmentId}`,
        },
      },
    );

    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:messageId/read", async (req, res) => {
  try {
    const message = await Message.findByIdAndUpdate(
      req.params.messageId,
      { isRead: true, readAt: new Date() },
      { new: true },
    );
    res.json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/conversation/:appointmentId/read/:userId", async (req, res) => {
  try {
    const { appointmentId, userId } = req.params;
    await Message.markConversationRead(appointmentId, userId);
    res.json({ message: "Conversation marked as read" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
