const router = require("express").Router();
const auth = require("../middlewares/authMiddleware");
const { getActivityLogs } = require("../controllers/activityLogController");

router.use(auth);

router.get("/", getActivityLogs);

module.exports = router;
