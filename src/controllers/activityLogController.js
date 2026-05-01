const ActivityLog = require("../models/ActivityLog");
const asyncHandler = require("../utils/asyncHandler");

const getActivityLogs = asyncHandler(async (req, res) => {
  const { limit = 50, userId } = req.query;
  
  const query = {};
  if (userId) query.user = userId;

  const logs = await ActivityLog.find(query)
    .sort({ timestamp: -1 })
    .limit(Number(limit))
    .populate("user", "name email role")
    .populate("task", "title");

  res.status(200).json({
    success: true,
    count: logs.length,
    logs
  });
});

const createActivityLog = async ({ user, action, task }) => {
  try {
    await ActivityLog.create({ user, action, task });
  } catch (err) {
    console.error("Failed to create activity log:", err.message);
  }
};

const getTaskTimeline = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const logs = await ActivityLog.find({ task: id })
    .sort({ timestamp: -1 })
    .populate("user", "name email role");

  res.status(200).json({
    success: true,
    logs
  });
});

module.exports = { getActivityLogs, createActivityLog, getTaskTimeline };
