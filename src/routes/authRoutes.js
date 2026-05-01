const router = require("express").Router();

const { signup, login, updateProfile, changePassword, uploadAvatar } = require("../controllers/authController");
const validate = require("../middlewares/validate");
const authMiddleware = require("../middlewares/authMiddleware");
const upload = require("../middlewares/upload");
const { authLimiter, uploadLimiter } = require("../middlewares/rateLimiters");
const {
  signupValidation,
  loginValidation,
  updateProfileValidation,
  changePasswordValidation
} = require("../validations/authValidation");

router.post("/signup", authLimiter, signupValidation, validate, signup);
router.post("/login", authLimiter, loginValidation, validate, login);

router.put("/profile", authMiddleware, updateProfileValidation, validate, updateProfile);
router.put("/password", authMiddleware, changePasswordValidation, validate, changePassword);
router.post("/avatar", authMiddleware, uploadLimiter, upload.single("avatar"), uploadAvatar);

module.exports = router;
