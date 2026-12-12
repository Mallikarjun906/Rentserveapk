const { getRedisConfig } = require("../config/redis");

const NAMESPACE = "ukrs:v1:";
const MAX_LOCAL_CACHE_ENTRIES = 500;
const localCache = new Map();
const inflight = new Map();

let redisClient = null;
const stats = {
  hits: 0,
  misses: 0,
  sets: 0,
  invalidations: 0,
  errors: 0,
};

function getClient() {
  if (redisClient) return redisClient;
  const { enabled, url } = getRedisConfig();
  if (!enabled) return null;

  try {
    const Redis = require("ioredis");
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: true,
    });
    redisClient.on("error", () => {
      stats.errors += 1;
    });
    return redisClient;
  } catch {
    return null;
  }
}

function fullKey(key) {
  return `${NAMESPACE}${key}`;
}

async function get(key) {
  const k = fullKey(key);
  const client = getClient();
  if (client && client.status === "ready") {
    try {
      const raw = await client.get(k);
      if (raw !== null) {
        stats.hits += 1;
        return JSON.parse(raw);
      }
      stats.misses += 1;
      return null;
    } catch {
      stats.errors += 1;
    }
  }

  const local = localCache.get(k);
  if (local && local.expiresAt > Date.now()) {
    stats.hits += 1;
    return local.value;
  }
  if (local) localCache.delete(k);
  stats.misses += 1;
  return null;
}

async function set(key, value, ttlSeconds = 60) {
  const k = fullKey(key);
  const ttl = Math.max(1, Number(ttlSeconds) || 60);
  stats.sets += 1;

  const client = getClient();
  if (client && client.status === "ready") {
    try {
      await client.set(k, JSON.stringify(value), "EX", ttl);
      return true;
    } catch {
      stats.errors += 1;
    }
  }

  if (localCache.size >= MAX_LOCAL_CACHE_ENTRIES) {
    const oldestKey = localCache.keys().next().value;
    if (oldestKey) localCache.delete(oldestKey);
  }
  localCache.set(k, { value, expiresAt: Date.now() + ttl * 1000 });
  return true;
}

async function getOrSet(key, ttlSeconds, fetcher) {
  const cached = await get(key);
  if (cached !== null) return cached;

  const k = fullKey(key);
  if (inflight.has(k)) {
    return inflight.get(k);
  }

  const promise = (async () => {
    try {
      const fresh = await fetcher();
      if (fresh !== undefined && fresh !== null) {
        await set(key, fresh, ttlSeconds);
      }
      return fresh;
    } finally {
      inflight.delete(k);
    }
  })();

  inflight.set(k, promise);
  return promise;
}

async function invalidatePrefix(prefix) {
  const fullPrefix = fullKey(prefix);
  stats.invalidations += 1;

  for (const key of localCache.keys()) {
    if (key.startsWith(fullPrefix)) {
      localCache.delete(key);
    }
  }

  const client = getClient();
  if (client && client.status === "ready") {
    try {
      let cursor = "0";
      do {
        const [nextCursor, keys] = await client.scan(cursor, "MATCH", `${fullPrefix}*`, "COUNT", 100);
        cursor = nextCursor;
        if (keys.length) {
          await client.del(...keys);
        }
      } while (cursor !== "0");
    } catch {
      stats.errors += 1;
    }
  }
}

function getStats() {
  const total = stats.hits + stats.misses;
  return {
    ...stats,
    hitRate: total > 0 ? Number((stats.hits / total).toFixed(3)) : 0,
    mode: redisClient && redisClient.status === "ready" ? "redis" : "memory-fallback",
  };
}

function clearLocalForTests() {
  localCache.clear();
  inflight.clear();
  stats.hits = 0;
  stats.misses = 0;
  stats.sets = 0;
  stats.invalidations = 0;
  stats.errors = 0;
}

module.exports = {
  get,
  set,
  getOrSet,
  invalidatePrefix,
  getStats,
  clearLocalForTests,
};
