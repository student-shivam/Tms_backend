const router = require("express").Router();

const auth = require("../middlewares/authMiddleware");
const role = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validate");
const uploadAttachment = require("../middlewares/uploadAttachment");
const { createTask, getTasks, updateTaskStatus, uploadTaskFile } = require("../controllers/taskController");
const { getTaskTimeline } = require("../controllers/activityLogController");
const { createTaskValidation, updateTaskStatusValidation } = require("../validations/taskValidation");
const { uploadLimiter } = require("../middlewares/rateLimiters");

router.use(auth);

router.post("/", createTaskValidation, validate, createTask);
router.get("/", getTasks);
router.get("/:id/timeline", getTaskTimeline);
router.post("/upload-file", uploadLimiter, uploadAttachment.single("file"), uploadTaskFile);
router.put("/:id", updateTaskStatusValidation, validate, updateTaskStatus);

module.exports = router;
