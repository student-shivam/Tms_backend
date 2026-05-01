const router = require("express").Router();

router.use("/auth", require("./authRoutes"));
router.use("/projects", require("./projectRoutes"));
router.use("/tasks", require("./taskRoutes"));
router.use("/notifications", require("./notificationRoutes"));
router.use("/activity-logs", require("./activityLogRoutes"));
router.use("/activity-log", require("./activityLogRoutes")); // Added singular support

module.exports = router;
