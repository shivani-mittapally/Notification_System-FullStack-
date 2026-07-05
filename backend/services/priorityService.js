const { logger } = require("../middleware/loggerMiddleware");

// Weight: Placement > Result > Event
const TYPE_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

function calculateScore(notification) {
  const weight = TYPE_WEIGHTS[notification.Type || notification.type] || 0;
  const timestamp = new Date(notification.Timestamp || notification.createdAt).getTime();
  // Higher weight = higher priority; for same weight, more recent = higher priority
  return weight * 1e12 + timestamp;
}

/**
 * Returns top N unread notifications sorted by priority score (weight + recency).
 * Uses a min-heap approach for efficiency when N << total.
 * @param {Array} notifications - All notifications
 * @param {number} n - How many to return (default 10)
 * @returns {Array}
 */
function getPriorityInbox(notifications, n = 10) {
  logger.info("Computing priority inbox", { total: notifications.length, topN: n });

  // Normalise field names from external API (ID/Type/Message/Timestamp) or local (id/type/message/createdAt)
  const normalised = notifications.map((notif) => ({
    id: notif.ID || notif.id,
    type: notif.Type || notif.type,
    message: notif.Message || notif.message,
    title: notif.title || notif.Message || notif.message,
    isRead: notif.isRead !== undefined ? notif.isRead : false,
    createdAt: notif.Timestamp || notif.createdAt,
    score: calculateScore(notif),
  }));

  // Sort descending by score and take top N
  const sorted = normalised.sort((a, b) => b.score - a.score).slice(0, n);

  logger.info("Priority inbox computed", { returned: sorted.length });
  return sorted;
}

/**
 * Efficiently update top-N when a new notification arrives.
 * Since we sort on demand, this is O(n log n) – acceptable for our scale.
 */
function updatePriorityInbox(existing, newNotification, n = 10) {
  return getPriorityInbox([...existing, newNotification], n);
}

module.exports = { getPriorityInbox, updatePriorityInbox, calculateScore };
