import app from "./app";
import { logger } from "./lib/logger";
import { pollAllCalendarChanges, refreshExpiringWebhooks } from "./lib/calendar-sync";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Initial calendar poll after a short startup delay (gives DB a moment to be ready)
  setTimeout(() => {
    pollAllCalendarChanges(logger).catch((err) => {
      logger.warn({ err }, "Initial calendar poll error");
    });
  }, 15_000);
});

// Background calendar poll every 15 minutes — keeps meetings in sync even
// when webhook registrations are absent or expired
const POLL_INTERVAL_MS = 15 * 60 * 1000;
setInterval(() => {
  pollAllCalendarChanges(logger).catch((err) => {
    logger.warn({ err }, "Background calendar poll error");
  });
}, POLL_INTERVAL_MS);

// Refresh expiring Google/Microsoft webhook channels daily
const WEBHOOK_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;
setInterval(() => {
  refreshExpiringWebhooks(logger).catch((err) => {
    logger.warn({ err }, "Webhook refresh error");
  });
}, WEBHOOK_REFRESH_INTERVAL_MS);
