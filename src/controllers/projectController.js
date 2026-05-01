const mongoose = require("mongoose");

const Project = require("../models/Project");
const User = require("../models/User");
const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getIO } = require("../socket");

function normalizeObjectIdArray(arr) {
  const unique = new Set((arr || []).map(String));
  return [...unique].filter((id) => mongoose.isValidObjectId(id)).map((id) => new mongoose.Types.ObjectId(id));
}

const createProject = asyncHandler(async (req, res) => {
  const { title, description, teamMembers = [] } = req.body;

  const creatorId = new mongoose.Types.ObjectId(req.user.id);
  
  // Resolve emails to IDs
  const resolvedMembers = await Promise.all(
    teamMembers.map(async (item) => {
      if (mongoose.isValidObjectId(item)) return item;
      const user = await User.findOne({ email: item.toLowerCase() });
      return user ? user._id : null;
    })
  );

  // Filter out nulls and convert to ObjectIds, adding unique members
  const members = normalizeObjectIdArray(resolvedMembers.filter(Boolean));

  if (!members.some((m) => m.equals(creatorId))) members.push(creatorId);

  const project = await Project.create({
    title,
    description,
    createdBy: creatorId,
    teamMembers: members
  });

  // Create notifications for team members (except creator)
  const io = getIO();
  members.forEach(async (memberId) => {
    if (memberId.equals(creatorId)) return;

    try {
      const notification = await Notification.create({
        user: memberId,
        type: "project_invited",
        title: "New project invitation",
        message: `You have been added to a new project: ${title}`,
        data: { projectId: project._id, projectTitle: title }
      });
      io.to(memberId.toString()).emit("notificationCreated", notification.toObject());
    } catch (err) {
      console.warn("Failed to notify member:", memberId, err.message);
    }
  });

  res.status(201).json({ success: true, project });
});

const getProjects = asyncHandler(async (req, res) => {
  const query =
    req.user.role === "admin"
      ? {}
      : { $or: [{ createdBy: req.user.id }, { teamMembers: req.user.id }] };

  const projects = await Project.find(query)
    .sort({ createdAt: -1 })
    .populate("createdBy", "name email role")
    .populate("teamMembers", "name email role");

  res.status(200).json({ success: true, projects });
});

const getProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid project ID");
  }

  const project = await Project.findById(id)
    .populate("createdBy", "name email role")
    .populate("teamMembers", "name email role");

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  // Check access
  if (req.user.role !== "admin") {
    const isCreator = project.createdBy._id.toString() === req.user.id;
    const isMember = project.teamMembers.some((m) => m._id.toString() === req.user.id);
    if (!isCreator && !isMember) throw new ApiError(403, "Forbidden");
  }

  res.status(200).json({ success: true, project });
});

module.exports = { createProject, getProjects, getProjectById };

