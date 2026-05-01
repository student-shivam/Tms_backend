const mongoose = require("mongoose");

const Task = require("../models/Task");
const Project = require("../models/Project");
const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getIO } = require("../socket");
const { ensureConfigured } = require("../config/cloudinary");
const { createActivityLog } = require("./activityLogController");

async function ensureProjectAccess({ user, projectId }) {
  const project = await Project.findById(projectId).select("teamMembers createdBy");
  if (!project) throw new ApiError(404, "Project not found");

  if (user.role === "admin") return project;

  const isMember = project.teamMembers.some((m) => m.toString() === user.id);
  const isCreator = project.createdBy.toString() === user.id;
  if (!isMember && !isCreator) throw new ApiError(403, "Forbidden");

  return project;
}

const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, assignedTo, projectId, dueDate } = req.body;

  const project = await ensureProjectAccess({ user: req.user, projectId });

  const assigneeId = new mongoose.Types.ObjectId(assignedTo);

  // If member, they can only assign to themselves
  if (req.user.role === "member" && assigneeId.toString() !== req.user.id) {
    throw new ApiError(403, "Members can only assign tasks to themselves");
  }

  const isAssigneeInProject = project.teamMembers.some((m) => m.equals(assigneeId));
  if (!isAssigneeInProject) {
    throw new ApiError(422, "assignedTo must be a member of the project");
  }

  const task = await Task.create({
    title,
    description,
    status: "pending", // Force pending on creation
    assignedTo: assigneeId,
    projectId,
    dueDate
  });

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email role")
    .populate("projectId", "title");

  const io = getIO();

  try {
    const notification = await Notification.create({
      user: assigneeId,
      type: "task_assigned",
      title: "New task assigned",
      message: `You have been assigned a new task: ${populatedTask.title}`,
      data: {
        taskId: populatedTask._id,
        projectId: populatedTask.projectId?._id || populatedTask.projectId,
        projectTitle: populatedTask.projectId?.title || null
      }
    });

    io.to(assigneeId.toString()).emit("notificationCreated", notification.toObject());
  } catch (err) {
    // Notification failure should not block task creation
    console.warn("Failed to create notification:", err?.message || err);
  }

  // New event names (required)
  io.emit("taskCreated", populatedTask);
  io.to(assigneeId.toString()).emit("taskCreated", populatedTask);
  io.emit("taskUpdated", populatedTask);

  // Backward-compatible events (existing frontend)
  io.to(assigneeId.toString()).emit("task-assigned", populatedTask);
  io.emit("task-updated", populatedTask);

  // Activity Log
  await createActivityLog({
    user: req.user.id,
    action: `Created task "${populatedTask.title}"`,
    task: populatedTask._id
  });

  res.status(201).json({ success: true, task: populatedTask });
});

const getTasks = asyncHandler(async (req, res) => {
  const { projectId } = req.query;

  const query = {};

  if (projectId) {
    if (!mongoose.isValidObjectId(projectId)) throw new ApiError(400, "Invalid projectId");
    await ensureProjectAccess({ user: req.user, projectId });
    query.projectId = projectId;
  } else if (req.user.role !== "admin") {
    const projects = await Project.find({ $or: [{ createdBy: req.user.id }, { teamMembers: req.user.id }] }).select(
      "_id"
    );
    query.projectId = { $in: projects.map((p) => p._id) };
  }

  const tasks = await Task.find(query)
    .sort({ createdAt: -1 })
    .populate("assignedTo", "name email role")
    .populate("projectId", "title");

  res.status(200).json({ success: true, tasks });
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid task id");

  const task = await Task.findById(id);
  if (!task) throw new ApiError(404, "Task not found");

  if (req.user.role !== "admin" && task.assignedTo.toString() !== req.user.id) {
    throw new ApiError(403, "Forbidden");
  }

  const validStatuses = ["pending", "in-progress", "completed"];
  if (!validStatuses.includes(status)) {
    throw new ApiError(400, "Invalid status value");
  }

  task.status = status;
  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email role")
    .populate("projectId", "title");

  const io = getIO();
  // New event name (required)
  io.emit("taskUpdated", populatedTask);

  // Backward-compatible event
  io.emit("task-updated", populatedTask);

  // Activity Log
  await createActivityLog({
    user: req.user.id,
    action: `Changed status of "${populatedTask.title}" to ${status}`,
    task: populatedTask._id
  });

  res.status(200).json({ success: true, task: populatedTask });
});

const uploadTaskFile = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "No file uploaded");

  const { taskId } = req.body;
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, "Invalid taskId");

  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, "Task not found");

  if (req.user.role !== "admin" && task.assignedTo.toString() !== req.user.id) {
    await ensureProjectAccess({ user: req.user, projectId: task.projectId });
  }

  let url = `/uploads/${req.file.filename}`;

  // Use Cloudinary if configured
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    try {
      const cloudinary = ensureConfigured();
      const resourceType = req.file.mimetype === "application/pdf" ? "raw" : "image";

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "ttm/tasks",
            resource_type: resourceType
          },
          (err, uploadResult) => {
            if (err) return reject(err);
            resolve(uploadResult);
          }
        );

        stream.end(req.file.buffer);
      });

      url = result.secure_url || result.url;
    } catch (err) {
      console.warn("Cloudinary upload failed for task file:", err.message);
    }
  }

  if (!url) throw new ApiError(500, "Upload failed");

  task.attachments = Array.isArray(task.attachments) ? [...task.attachments, url] : [url];
  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email role")
    .populate("projectId", "title");

  const io = getIO();
  io.emit("taskUpdated", populatedTask);
  io.emit("task-updated", populatedTask);

  // Activity Log
  await createActivityLog({
    user: req.user.id,
    action: `Uploaded attachment to "${populatedTask.title}"`,
    task: populatedTask._id
  });

  res.status(200).json({ success: true, url, task: populatedTask });
});

module.exports = { createTask, getTasks, updateTaskStatus, uploadTaskFile };
