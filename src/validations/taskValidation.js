const { body, param } = require("express-validator");
const mongoose = require("mongoose");

const createTaskValidation = [
  body("title").isString().trim().notEmpty().isLength({ max: 160 }),
  body("description").optional().isString().trim().isLength({ max: 5000 }),
  body("status").optional().isIn(["pending", "in-progress", "completed"]),
  body("assignedTo")
    .custom((v) => mongoose.isValidObjectId(v))
    .withMessage("assignedTo must be a valid user ID"),
  body("projectId")
    .custom((v) => mongoose.isValidObjectId(v))
    .withMessage("projectId must be a valid project ID"),
  body("dueDate").optional().isISO8601().toDate()
];

const updateTaskStatusValidation = [
  param("id").custom((v) => mongoose.isValidObjectId(v)).withMessage("Invalid task id"),
  body("status").isIn(["pending", "in-progress", "completed"])
];

module.exports = { createTaskValidation, updateTaskStatusValidation };

