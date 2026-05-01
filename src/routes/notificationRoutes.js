const router = require("express").Router();

const auth = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validate");
const { getMyNotifications, markNotificationRead, markAllRead } = require("../controllers/notificationController");
const { getMyNotificationsValidation, markNotificationReadValidation } = require("../validations/notificationValidation");

router.use(auth);

router.get("/", getMyNotificationsValidation, validate, getMyNotifications);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markNotificationReadValidation, validate, markNotificationRead);

module.exports = router;

