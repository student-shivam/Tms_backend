const { body } = require("express-validator");
const mongoose = require("mongoose");

const createProjectValidation = [
  body("title").isString().trim().notEmpty().isLength({ max: 120 }),
  body("description").optional().isString().trim().isLength({ max: 2000 }),
  body("teamMembers")
    .optional()
    .isArray()
    .custom((arr) => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return arr.every((id) => mongoose.isValidObjectId(id) || emailRegex.test(id));
    })
    .withMessage("teamMembers must be an array of valid user IDs or emails")
];

module.exports = { createProjectValidation };

