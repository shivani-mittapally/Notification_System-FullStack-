const app = require("./app");
const { logger } = require("./middleware/loggerMiddleware");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  logger.info("Server started", { port: PORT, env: process.env.NODE_ENV || "development" });
  // No console.log — using logger middleware only
});
