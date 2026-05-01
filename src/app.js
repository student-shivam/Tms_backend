const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const routes = require("./routes");
const { notFound, errorHandler } = require("./middlewares/errorMiddleware");
const sanitizeMiddleware = require("./middlewares/sanitizeMiddleware");

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    // Allow frontend (different origin, e.g. :5173) to load avatar images from `/uploads`
    crossOriginResourcePolicy: false
  })
);
app.use(
  cors({
    origin: true,
    credentials: true
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(sanitizeMiddleware);

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.use("/uploads", (req, res, next) => {
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Team Task Management API is running 🚀"
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

const skipDb = String(process.env.SKIP_DB || "").toLowerCase() === "true";
if (skipDb) {
  app.use("/api", (req, res) => {
    res.status(503).json({
      error: "DB_UNAVAILABLE",
      message:
        "MongoDB is not connected. Fix MONGODB_URI / Atlas IP whitelist, or set SKIP_DB=false to enable DB."
    });
  });
} else {
  app.use("/api", routes);
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
