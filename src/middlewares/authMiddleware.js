const jwt = require("jsonwebtoken");

const ApiError = require("../utils/ApiError");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

function getTokenFromHeader(req) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
}

const authMiddleware = asyncHandler(async (req, res, next) => {
  const token = getTokenFromHeader(req);
  if (!token) throw new ApiError(401, "Authorization token missing");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new ApiError(401, "Invalid or expired token");
  }

  const user = await User.findById(payload.sub).select("name email role");
  if (!user) throw new ApiError(401, "User no longer exists");

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role
  };

  next();
});

module.exports = authMiddleware;

