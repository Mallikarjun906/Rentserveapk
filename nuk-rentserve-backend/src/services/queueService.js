const { getRedisConfig } = require("../config/redis");
const logger = require("../utils/logger");

let notificationQueue = null;
let maintenanceQueue = null;
const processedJobIds = new Set();

function getQueues() {
  const { enabled, url } = getRedisConfig();
  if (!enabled) return { enabled: false, notificationQueue: null, maintenanceQueue: null };

  if (!notificationQueue || !maintenanceQueue) {
    const { Queue } = require("bullmq");
    const Redis = require("ioredis");
    const connection = new Redis(url, { maxRetriesPerRequest: null });

    notificationQueue = new Queue("ukrs-notifications", {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 500,
        removeOnFail: 1000,
      },
    });

    maintenanceQueue = new Queue("ukrs-maintenance", {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: 200,
        removeOnFail: 500,
      },
    });
  }

  return { enabled: true, notificationQueue, maintenanceQueue };
}

async function enqueueNotification({ jobId, type, recipientId, title, message }) {
  const cleanJobId = String(jobId || `${type}:${recipientId}:${Date.now()}`);
  // Idempotency guard for in-process / fallback mode
  if (processedJobIds.has(cleanJobId)) {
    return { queued: false, deduplicated: true, jobId: cleanJobId };
  }
  processedJobIds.add(cleanJobId);
  if (processedJobIds.size > 5000) {
    const first = processedJobIds.values().next().value;
    processedJobIds.delete(first);
  }

  const { enabled, notificationQueue: q } = getQueues();
  if (!enabled || !q) {
    return { queued: false, mode: "inline-fallback", jobId: cleanJobId };
  }

  const job = await q.add(
    type || "notification",
    { type, recipientId: String(recipientId || ""), title, message },
    { jobId: cleanJobId }
  );
  return { queued: true, mode: "bullmq", jobId: job.id };
}

async function getQueueHealth() {
  const { enabled, notificationQueue: nq, maintenanceQueue: mq } = getQueues();
  if (!enabled || !nq || !mq) {
    return { enabled: false, mode: "inline-fallback" };
  }
  try {
    const [nCounts, mCounts] = await Promise.all([nq.getJobCounts(), mq.getJobCounts()]);
    return {
      enabled: true,
      mode: "bullmq",
      queues: {
        notifications: nCounts,
        maintenance: mCounts,
      },
    };
  } catch (err) {
    logger.warn("queue_health_error", { error: err.message });
    return { enabled: false, mode: "error", error: err.message };
  }
}

module.exports = {
  getQueues,
  enqueueNotification,
  getQueueHealth,
};
