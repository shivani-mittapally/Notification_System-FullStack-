const express = require("express");
const cors = require("cors");
const loggerMiddleware = require("./middleware/loggerMiddleware");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware (required per evaluation constraints)
app.use(loggerMiddleware);

// Routes
app.use("/api/notifications", notificationRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  const { logger } = require("./middleware/loggerMiddleware");
  logger.error("Unhandled error", { error: err.message, stack: err.stack });
  res.status(500).json({ success: false, error: "Internal server error" });
});

module.exports = app;
