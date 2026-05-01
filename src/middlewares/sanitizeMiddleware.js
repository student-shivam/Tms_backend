const ApiError = require("../utils/ApiError");

function hasUnsafeKey(key) {
  return typeof key === "string" && (key.includes("$") || key.includes("."));
}

function sanitizeValue(value) {
  if (typeof value === "string") {
    // trim and remove null bytes / control chars that can cause parser quirks
    return value.trim().replace(/[\u0000-\u001F\u007F]/g, "");
  }
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") return sanitizeObject(value);
  return value;
}

function sanitizeObject(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (hasUnsafeKey(k)) {
      throw new ApiError(400, "Invalid request keys");
    }
    out[k] = sanitizeValue(v);
  }
  return out;
}

module.exports = function sanitizeMiddleware(req, _res, next) {
  try {
    if (req.body && typeof req.body === "object") req.body = sanitizeObject(req.body);
    if (req.query && typeof req.query === "object") req.query = sanitizeObject(req.query);
    if (req.params && typeof req.params === "object") req.params = sanitizeObject(req.params);
    next();
  } catch (err) {
    next(err);
  }
};

