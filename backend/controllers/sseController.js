const { logger } = require("../middleware/loggerMiddleware");

// In-memory set of connected SSE clients
const clients = new Set();

// Called by notificationController when a new notification is created
function broadcastNewNotification(notification) {
  const data = JSON.stringify({ type: "NEW_NOTIFICATION", payload: notification });
  clients.forEach((res) => {
    try {
      res.write(`data: ${data}\n\n`);
    } catch (err) {
      logger.error("SSE write failed", { error: err.message });
      clients.delete(res);
    }
  });
  logger.info("SSE broadcast sent", { clientCount: clients.size });
}

// GET /api/notifications/stream
function stream(req, res) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  // Send heartbeat to keep connection alive
  res.write("data: {\"type\":\"CONNECTED\"}\n\n");

  clients.add(res);
  logger.info("SSE client connected", { totalClients: clients.size });

  const heartbeat = setInterval(() => {
    try {
      res.write("data: {\"type\":\"HEARTBEAT\"}\n\n");
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on("close", () => {
    clients.delete(res);
    clearInterval(heartbeat);
    logger.info("SSE client disconnected", { totalClients: clients.size });
  });
}

module.exports = { stream, broadcastNewNotification };
