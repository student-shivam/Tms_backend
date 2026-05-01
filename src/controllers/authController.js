const jwt = require("jsonwebtoken");

const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { ensureConfigured } = require("../config/cloudinary");

function signToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

const signup = asyncHandler(async (req, res) => {
  const { name, email, password, role, adminCode } = req.body;

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) throw new ApiError(409, "Email already in use");

  let resolvedRole = "member";
  if (role === "admin") {
    if (!process.env.ADMIN_SIGNUP_CODE) {
      throw new ApiError(403, "Admin signup is disabled");
    }
    if (adminCode !== process.env.ADMIN_SIGNUP_CODE) {
      throw new ApiError(403, "Invalid admin signup code");
    }
    resolvedRole = "admin";
  }

  const user = await User.create({
    name,
    email: String(email).toLowerCase(),
    password,
    role: resolvedRole
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email).toLowerCase() }).select(
    "+password name email role avatarUrl"
  );
  if (!user) throw new ApiError(401, "Invalid credentials");

  const ok = await user.comparePassword(password);
  if (!ok) throw new ApiError(401, "Invalid credentials");

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");

  if (email && email !== user.email) {
    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) throw new ApiError(409, "Email already in use");
    user.email = email;
  }
  if (name) user.name = name;

  await user.save();
  res.status(200).json({
    success: true,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl }
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select("+password");
  if (!user) throw new ApiError(404, "User not found");

  const ok = await user.comparePassword(currentPassword);
  if (!ok) throw new ApiError(401, "Invalid current password");

  user.password = newPassword;
  await user.save();

  res.status(200).json({ success: true, message: "Password updated" });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "No file uploaded");

  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");

  let finalUrl = `/uploads/${req.file.filename}`;

  // Use Cloudinary if configured
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    try {
      const cloudinary = ensureConfigured();
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "avatars",
        use_filename: true
      });
      finalUrl = result.secure_url;
    } catch (err) {
      console.warn("Cloudinary upload failed, falling back to local:", err.message);
    }
  }

  user.avatarUrl = finalUrl;
  await user.save();

  res.status(200).json({
    success: true,
    avatarUrl: user.avatarUrl,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl }
  });
});

module.exports = { signup, login, updateProfile, changePassword, uploadAvatar };
