const { query, param } = require("express-validator");
const mongoose = require("mongoose");

const getMyNotificationsValidation = [
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt()
];

const markNotificationReadValidation = [
  param("id").custom((v) => mongoose.isValidObjectId(v)).withMessage("Invalid notification ID")
];

module.exports = {
  getMyNotificationsValidation,
  markNotificationReadValidation
};
