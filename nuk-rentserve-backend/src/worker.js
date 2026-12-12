require("dotenv").config();
const { getRedisConfig } = require("./config/redis");
const logger = require("./utils/logger");

async function startWorker() {
  const { enabled, url } = getRedisConfig();
  if (!enabled) {
    logger.warn("worker_skipped", { reason: "REDIS_URL is not configured." });
    return null;
  }

  const { Worker } = require("bullmq");
  const Redis = require("ioredis");
  const connection = new Redis(url, { maxRetriesPerRequest: null });

  const notificationWorker = new Worker(
    "ukrs-notifications",
    async (job) => {
      logger.info("worker_processing_notification", {
        jobId: job.id,
        type: job.data?.type,
        recipientId: job.data?.recipientId,
      });
      return { delivered: true, processedAt: new Date().toISOString() };
    },
    { connection, concurrency: 5 }
  );

  notificationWorker.on("failed", (job, err) => {
    logger.error("worker_job_failed", {
      queue: "ukrs-notifications",
      jobId: job?.id,
      attemptsMade: job?.attemptsMade,
      error: err.message,
    });
  });

  const shutdown = async (signal) => {
    logger.info("worker_shutting_down", { signal });
    await notificationWorker.close();
    await connection.quit();
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  logger.info("worker_started", { queues: ["ukrs-notifications"] });
  return notificationWorker;
}

if (require.main === module) {
  startWorker().catch((err) => {
    logger.error("worker_boot_failed", { error: err.message });
    process.exit(1);
  });
}

module.exports = { startWorker };
