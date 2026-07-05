const fs = require("fs");
const path = require("path");

const logFile = path.join(__dirname, "../logs/app.log");

// Ensure logs directory exists
const logsDir = path.join(__dirname, "../logs");
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

function writeLog(level, message, meta = {}) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };
  const line = JSON.stringify(logEntry) + "\n";

  // Write to file (async, non-blocking)
  fs.appendFile(logFile, line, (err) => {
    // Silent fail on log write error to not disrupt request
  });
}

const logger = {
  info: (message, meta) => writeLog("INFO", message, meta),
  warn: (message, meta) => writeLog("WARN", message, meta),
  error: (message, meta) => writeLog("ERROR", message, meta),
};

// Express request-logging middleware
const loggerMiddleware = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info("HTTP Request", {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: duration,
      ip: req.ip,
    });
  });

  next();
};

module.exports = loggerMiddleware;
module.exports.logger = logger;
