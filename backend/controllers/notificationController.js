const notificationService = require("../services/notificationService");
const priorityService = require("../services/priorityService");
const { logger } = require("../middleware/loggerMiddleware");
const { broadcastNewNotification } = require("./sseController");

// POST /api/notifications – create a local notification + broadcast via SSE
async function create(req, res) {
  try {
    const notification = notificationService.createNotification(req.body);
    // Broadcast real-time to all connected SSE clients
    broadcastNewNotification(notification);
    res.status(201).json({ success: true, data: notification });
  } catch (err) {
    logger.error("Create notification failed", { error: err.message });
    res.status(400).json({ success: false, error: err.message });
  }
}

// GET /api/notifications – list local notifications
function getAll(req, res) {
  try {
    const { type, limit, page } = req.query;
    const result = notificationService.getAllNotifications({ type, limit, page });
    res.json({ success: true, ...result });
  } catch (err) {
    logger.error("Get all notifications failed", { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
}

// GET /api/notifications/external – proxy the external evaluation API
async function getExternal(req, res) {
  try {
    const { limit, page, notification_type } = req.query;
    const data = await notificationService.fetchExternalNotifications({ limit, page, notification_type });
    res.json({ success: true, notifications: data });
  } catch (err) {
    logger.error("External API fetch failed", { error: err.message });
    res.status(502).json({ success: false, error: err.message });
  }
}

// GET /api/notifications/priority – top N priority notifications
async function getPriority(req, res) {
  try {
    const n = parseInt(req.query.n) || 10;
    const { notification_type } = req.query;
    const params = {};
    if (notification_type) params.notification_type = notification_type;
    const externalData = await notificationService.fetchExternalNotifications(params);
    const prioritised = priorityService.getPriorityInbox(externalData, n);
    res.json({ success: true, notifications: prioritised, topN: n });
  } catch (err) {
    logger.error("Priority inbox failed", { error: err.message });
    res.status(502).json({ success: false, error: err.message });
  }
}

// GET /api/notifications/:id
function getOne(req, res) {
  try {
    const notification = notificationService.getNotificationById(req.params.id);
    if (!notification) return res.status(404).json({ success: false, error: "Notification not found" });
    res.json({ success: true, data: notification });
  } catch (err) {
    logger.error("Get notification failed", { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
}

// PATCH /api/notifications/:id/read
function markRead(req, res) {
  try {
    const notification = notificationService.markAsRead(req.params.id);
    if (!notification) return res.status(404).json({ success: false, error: "Notification not found" });
    res.json({ success: true, data: notification });
  } catch (err) {
    logger.error("Mark read failed", { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
}

// PATCH /api/notifications/read-all
function markAllRead(req, res) {
  try {
    const result = notificationService.markAllAsRead();
    res.json({ success: true, ...result });
  } catch (err) {
    logger.error("Mark all read failed", { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
}

// DELETE /api/notifications/:id
function remove(req, res) {
  try {
    const notification = notificationService.deleteNotification(req.params.id);
    if (!notification) return res.status(404).json({ success: false, error: "Notification not found" });
    res.json({ success: true, data: notification });
  } catch (err) {
    logger.error("Delete notification failed", { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { create, getAll, getExternal, getPriority, getOne, markRead, markAllRead, remove };
