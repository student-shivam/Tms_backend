const { body } = require("express-validator");

function isStrongPassword(pw) {
  if (typeof pw !== "string") return false;
  // >= 8 chars, at least 1 letter and 1 number (simple, practical baseline)
  return pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
}

const signupValidation = [
  body("name").isString().trim().notEmpty().isLength({ max: 80 }),
  body("email").isEmail().normalizeEmail(),
  body("password")
    .isString()
    .isLength({ min: 8, max: 200 })
    .custom((pw) => isStrongPassword(pw))
    .withMessage("Password must be at least 8 chars and include letters + numbers"),
  body("role").optional().isIn(["admin", "member"]),
  body("adminCode").optional().isString().isLength({ min: 1, max: 200 })
];

const loginValidation = [
  body("email").isEmail().normalizeEmail(),
  body("password").isString().notEmpty().isLength({ max: 200 })
];

const updateProfileValidation = [
  body("name").optional().isString().trim().notEmpty().isLength({ max: 80 }),
  body("email").optional().isEmail().normalizeEmail()
];

const changePasswordValidation = [
  body("currentPassword").isString().notEmpty().isLength({ max: 200 }),
  body("newPassword")
    .isString()
    .isLength({ min: 8, max: 200 })
    .custom((pw) => isStrongPassword(pw))
    .withMessage("Password must be at least 8 chars and include letters + numbers")
];

module.exports = { signupValidation, loginValidation, updateProfileValidation, changePasswordValidation };
