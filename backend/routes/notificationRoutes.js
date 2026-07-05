const express = require("express");
const router = express.Router();
const controller = require("../controllers/notificationController");
const sseController = require("../controllers/sseController");

// Real-time SSE stream
router.get("/stream", sseController.stream);

// External API proxy
router.get("/external", controller.getExternal);

// Priority inbox (uses external API)
router.get("/priority", controller.getPriority);

// Mark all read (must be before /:id)
router.patch("/read-all", controller.markAllRead);

// Local CRUD
router.post("/", controller.create);
router.get("/", controller.getAll);
router.get("/:id", controller.getOne);
router.patch("/:id/read", controller.markRead);
router.delete("/:id", controller.remove);

module.exports = router;
