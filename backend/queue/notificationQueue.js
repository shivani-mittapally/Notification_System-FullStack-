const { logger } = require("../middleware/loggerMiddleware");

// Simple in-memory queue to simulate async processing
const queue = [];
let processing = false;

async function processQueue() {
  if (processing || queue.length === 0) return;
  processing = true;

  while (queue.length > 0) {
    const job = queue.shift();
    try {
      logger.info("Processing queue job", { jobId: job.id, type: job.type });
      await job.handler();
      logger.info("Queue job completed", { jobId: job.id });
    } catch (err) {
      logger.error("Queue job failed", { jobId: job.id, error: err.message });
    }
  }

  processing = false;
}

function enqueue(id, type, handler) {
  const job = { id, type, handler, enqueuedAt: new Date().toISOString() };
  queue.push(job);
  logger.info("Job enqueued", { jobId: id, type });
  // Process asynchronously
  setImmediate(processQueue);
}

module.exports = { enqueue };
