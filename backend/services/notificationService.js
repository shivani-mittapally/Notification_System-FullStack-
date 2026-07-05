const axios = require("axios");
const notifications = require("../database/db");
const Notification = require("../models/Notification");
const { logger } = require("../middleware/loggerMiddleware");

const EXTERNAL_API = "http://4.224.186.213/evaluation-service/notifications";

// Fetch notifications from external API with optional filters
async function fetchExternalNotifications({ limit, page, notification_type } = {}) {
  try {
    const params = {};
    if (limit) params.limit = limit;
    if (page) params.page = page;
    if (notification_type) params.notification_type = notification_type;

    logger.info("Fetching from external API", { params });

    const response = await axios.get(EXTERNAL_API, {
      params,
      timeout: 8000,
      headers: { "Content-Type": "application/json" },
    });

    const data = response.data;
    const items = data.notifications || [];

    logger.info("External API response received", { count: items.length });
    return items;
  } catch (err) {
    logger.error("External API fetch failed", { error: err.message });
    throw new Error("Failed to fetch notifications from external service");
  }
}

// Local in-memory CRUD
function createNotification(data) {
  const { title, message, type } = data;

  if (!title || !message || !type) {
    throw new Error("title, message, and type are required");
  }

  const validTypes = ["Placement", "Result", "Event"];
  if (!validTypes.includes(type)) {
    throw new Error(`type must be one of: ${validTypes.join(", ")}`);
  }

  const notification = new Notification({ title, message, type });
  notifications.push(notification);

  logger.info("Notification created", { id: notification.id, type });
  return notification;
}

function getAllNotifications({ type, limit, page } = {}) {
  let result = [...notifications];

  if (type) {
    result = result.filter((n) => n.type === type);
  }

  // Pagination
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || result.length;
  const start = (pageNum - 1) * limitNum;
  const paginated = result.slice(start, start + limitNum);

  logger.info("Fetched local notifications", {
    total: result.length,
    returned: paginated.length,
    page: pageNum,
  });

  return {
    notifications: paginated,
    total: result.length,
    page: pageNum,
    limit: limitNum,
  };
}

function getNotificationById(id) {
  const notification = notifications.find((n) => n.id === id);
  if (!notification) return null;
  return notification;
}

function markAsRead(id) {
  const notification = notifications.find((n) => n.id === id);
  if (!notification) return null;
  notification.isRead = true;
  logger.info("Notification marked as read", { id });
  return notification;
}

function markAllAsRead() {
  notifications.forEach((n) => (n.isRead = true));
  logger.info("All notifications marked as read");
  return { updated: notifications.length };
}

function deleteNotification(id) {
  const index = notifications.findIndex((n) => n.id === id);
  if (index === -1) return null;
  const [removed] = notifications.splice(index, 1);
  logger.info("Notification deleted", { id });
  return removed;
}

module.exports = {
  fetchExternalNotifications,
  createNotification,
  getAllNotifications,
  getNotificationById,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
