const cacheService = require("../services/cacheService");
const { getQueueHealth } = require("../services/queueService");

const state = {
  startedAt: Date.now(),
  totalRequests: 0,
  totalErrors: 0,
  latenciesMs: [],
};

function recordRequestMetric({ statusCode, durationMs }) {
  state.totalRequests += 1;
  if (statusCode >= 500) state.totalErrors += 1;
  state.latenciesMs.push(durationMs);
  if (state.latenciesMs.length > 500) {
    state.latenciesMs.shift();
  }
}

async function getObservabilitySnapshot() {
  const sorted = [...state.latenciesMs].sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] || sorted[sorted.length - 1] : 0;
  const mem = process.memoryUsage();
  const queueHealth = await getQueueHealth();

  return {
    uptimeSeconds: Math.floor((Date.now() - state.startedAt) / 1000),
    requests: {
      total: state.totalRequests,
      errors5xx: state.totalErrors,
      p95LatencyMs: p95,
    },
    memoryMB: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    },
    cache: cacheService.getStats(),
    queues: queueHealth,
  };
}

module.exports = { recordRequestMetric, getObservabilitySnapshot };
