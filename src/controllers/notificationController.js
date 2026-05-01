const mongoose = require("mongoose");

const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const getMyNotifications = asyncHandler(async (req, res) => {
  const limitRaw = Number(req.query.limit || 20);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 50) : 20;

  const notifications = await Notification.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  const unreadCount = await Notification.countDocuments({ user: req.user.id, readAt: null });

  res.status(200).json({ success: true, notifications, unreadCount });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid notification id");

  const notification = await Notification.findOne({ _id: id, user: req.user.id });
  if (!notification) throw new ApiError(404, "Notification not found");

  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }

  res.status(200).json({ success: true, notification });
});

const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user.id, readAt: null }, { $set: { readAt: new Date() } });
  res.status(200).json({ success: true });
});

module.exports = { getMyNotifications, markNotificationRead, markAllRead };

