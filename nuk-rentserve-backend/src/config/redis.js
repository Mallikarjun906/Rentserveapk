function getRedisConfig() {
  const url = String(process.env.REDIS_URL || "").trim();
  return {
    enabled: Boolean(url),
    url,
  };
}

function createRedisRateLimitStore(prefix = "rl:") {
  const { enabled, url } = getRedisConfig();
  if (!enabled) return undefined;

  try {
    const RedisStore = require("rate-limit-redis").default || require("rate-limit-redis");
    const Redis = require("ioredis");
    const client = new Redis(url, { maxRetriesPerRequest: 2, enableReadyCheck: false });
    return new RedisStore({
      prefix,
      sendCommand: (...args) => client.call(...args),
    });
  } catch {
    return undefined;
  }
}

async function attachSocketRedisAdapter(io) {
  const { enabled, url } = getRedisConfig();
  if (!enabled || !io) return { enabled: false, mode: "memory" };

  try {
    const { createAdapter } = require("@socket.io/redis-adapter");
    const Redis = require("ioredis");
    const pubClient = new Redis(url);
    const subClient = pubClient.duplicate();
    io.adapter(createAdapter(pubClient, subClient));
    return { enabled: true, mode: "redis-adapter" };
  } catch {
    return { enabled: false, mode: "memory-fallback" };
  }
}

module.exports = { getRedisConfig, createRedisRateLimitStore, attachSocketRedisAdapter };
