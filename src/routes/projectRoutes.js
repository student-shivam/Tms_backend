const router = require("express").Router();

const auth = require("../middlewares/authMiddleware");
const role = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validate");
const { createProject, getProjects, getProjectById } = require("../controllers/projectController");
const { createProjectValidation } = require("../validations/projectValidation");

router.use(auth);

router.post("/", role("admin"), createProjectValidation, validate, createProject);
router.get("/", getProjects);
router.get("/:id", getProjectById);

module.exports = router;

