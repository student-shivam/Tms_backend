const mongoose = require("mongoose");

const ApiError = require("../utils/ApiError");

function notFound(req, res, next) {
  // Some hosting setups / misconfigured reverse proxies may hit `/` even when the app is intended
  // to be used via `/api`. Make `/` a safe informational endpoint instead of a hard 404.
  if (req.method === "GET" && (req.originalUrl === "/" || req.path === "/")) {
    return res.status(200).json({
      success: true,
      message: "Team Task Management API is running 🚀",
      health: "/health",
      apiBase: "/api"
    });
  }
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  const isProd = process.env.NODE_ENV === "production";

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details;

  if (err && (err.name === "MulterError" || err.message === "Invalid file type")) {
    statusCode = 400;
    message = err.name === "MulterError" && err.code === "LIMIT_FILE_SIZE" ? "File too large (max 5MB)" : message;
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Invalid or expired token";
  }

  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = "Invalid ID format";
    details = { path: err.path, value: err.value };
  }

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  }

  if (err && err.code === 11000) {
    statusCode = 409;
    message = "Duplicate key error";
    details = err.keyValue;
  }

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : null),
    ...(isProd ? null : { stack: err.stack })
  });
}

module.exports = { notFound, errorHandler };
