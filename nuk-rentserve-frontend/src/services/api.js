const envObj = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const envApiBase = (envObj.VITE_API_BASE_URL || '').trim();
const isProdBuild = Boolean(envObj.PROD);

// In production builds, fall back to the HTTPS production API and never localhost.
const API_BASE = (
  envApiBase && (!isProdBuild || !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(envApiBase))
    ? envApiBase
    : 'https://rentserveapk.onrender.com/api/v1'
).replace(/\/$/, '');

export const RATE_LIMIT_MESSAGE = 'Too many requests. Please wait a moment and try again.';

export const readUser = () => {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    return JSON.parse(sessionStorage.getItem('nuk_user') || 'null');
  } catch {
    return null;
  }
};

export const readToken = () =>
  typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('nuk_access_token') : null;

const notifyAuthChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('nuk-auth-change'));
  }
};

export function saveSession(payload) {
  const data = payload?.data ?? payload;
  if (!data?.user || !data?.accessToken) {
    throw new Error('The server did not return a valid login session.');
  }
  sessionStorage.setItem('nuk_user', JSON.stringify(data.user));
  sessionStorage.setItem('nuk_access_token', data.accessToken);
  if (data.refreshToken) sessionStorage.setItem('nuk_refresh_token', data.refreshToken);
  clearApiCache();
  notifyAuthChange();
  return data.user;
}

export function clearSession() {
  ['nuk_user', 'nuk_access_token', 'nuk_refresh_token'].forEach((k) =>
    sessionStorage.removeItem(k)
  );
  clearApiCache();
  notifyAuthChange();
}

export async function logoutSession() {
  const refreshToken = sessionStorage.getItem('nuk_refresh_token');
  try {
    await api('/auth/logout', { method: 'POST', body: { refreshToken } });
  } catch {}
  try {
    if (typeof window !== 'undefined') {
      window.google?.accounts?.id?.disableAutoSelect?.();
    }
  } catch {}
  clearSession();
}

let refreshPromise = null;

async function tryRefreshToken() {
  const refreshToken = sessionStorage.getItem('nuk_refresh_token');
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ refreshToken })
        });
        if (!res.ok) return null;
        const json = await res.json().catch(() => null);
        const data = json?.data ?? json;
        if (data?.accessToken) {
          sessionStorage.setItem('nuk_access_token', data.accessToken);
          if (data.refreshToken) sessionStorage.setItem('nuk_refresh_token', data.refreshToken);
          return data.accessToken;
        }
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

// --- Request Deduplication, Public Caching, Abort & HTTP 429 Cooldown ---

const responseCache = new Map();
const inFlightGets = new Map();
const cooldowns = new Map(); // bucketKey -> { until: number, streak: number }
const rateLimitListeners = new Set();

function notifyRateLimitChange() {
  rateLimitListeners.forEach((cb) => {
    try {
      cb();
    } catch {}
  });
}

export function subscribeRateLimit(listener) {
  rateLimitListeners.add(listener);
  return () => rateLimitListeners.delete(listener);
}

function getBucketKey(cleanPath) {
  const base = String(cleanPath || '').split('?')[0].replace(/^\/+/, '');
  return base.split('/')[0] || 'api';
}

function getCooldownUntil(bucketKey) {
  const specific = cooldowns.get(bucketKey)?.until || 0;
  const global = cooldowns.get('__global__')?.until || 0;
  return Math.max(specific, global);
}

export function getRateLimitRemainingMs(path = '') {
  const bucket = path ? getBucketKey(path) : '__global__';
  const until = path ? getCooldownUntil(bucket) : Math.max(0, ...Array.from(cooldowns.values(), (v) => v.until || 0));
  return Math.max(0, until - Date.now());
}

export function clearApiCache(prefix = '') {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  const cleanPrefix = String(prefix).replace(/^\/+/, '');
  for (const key of responseCache.keys()) {
    if (key.includes(`/${cleanPrefix}`)) {
      responseCache.delete(key);
    }
  }
}

export function resetApiStateForTests() {
  responseCache.clear();
  inFlightGets.clear();
  cooldowns.clear();
}

function defaultCacheTtlMs(cleanPath) {
  const base = cleanPath.split('?')[0];
  if (base === 'categories') return 5 * 60 * 1000;
  if (
    base === 'properties' ||
    base === 'services' ||
    base === 'providers' ||
    base === 'reviews'
  ) {
    return 45 * 1000;
  }
  if (
    /^(properties|services|providers)\/[^/]+$/.test(base) &&
    !base.endsWith('/mine') &&
    !base.endsWith('/me')
  ) {
    return 30 * 1000;
  }
  return 0;
}

function parseRetryAfterMs(headers, previousStreak = 0) {
  const retryAfter = headers?.get?.('Retry-After') || headers?.get?.('retry-after');
  if (retryAfter) {
    const secs = Number(retryAfter);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(120_000, Math.max(5_000, secs * 1000));
    }
    const dateMs = Date.parse(retryAfter);
    if (Number.isFinite(dateMs)) {
      const diff = dateMs - Date.now();
      if (diff > 0) return Math.min(120_000, Math.max(5_000, diff));
    }
  }

  const rateLimitReset = headers?.get?.('RateLimit-Reset') || headers?.get?.('ratelimit-reset');
  if (rateLimitReset) {
    const resetVal = Number(rateLimitReset);
    if (Number.isFinite(resetVal) && resetVal > 0) {
      const ms = resetVal > 1_000_000_000 ? resetVal * 1000 - Date.now() : resetVal * 1000;
      if (ms > 0) return Math.min(120_000, Math.max(5_000, ms));
    }
  }

  // Bounded exponential backoff with jitter: ~15s -> ~30s -> ~60s -> max 120s
  const base = Math.min(120_000, 15_000 * Math.pow(2, Math.min(previousStreak, 3)));
  const jitter = Math.floor(Math.random() * 2500);
  return base + jitter;
}

function makeRateLimitError(retryAfterMs) {
  const err = new Error(RATE_LIMIT_MESSAGE);
  err.name = 'RateLimitError';
  err.status = 429;
  err.isRateLimited = true;
  err.retryAfterMs = retryAfterMs;
  return err;
}

function makeAbortError() {
  const err = new Error('Request aborted');
  err.name = 'AbortError';
  return err;
}

function buildUrl(cleanPath, query) {
  const originFallback =
    typeof window !== 'undefined' && window.location ? window.location.origin : 'https://rentserveapk.onrender.com';
  const url = new URL(`${API_BASE}/${cleanPath}`, originFallback);
  Object.entries(query || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
  return url;
}

function invalidateForMutation(cleanPath) {
  const bucket = getBucketKey(cleanPath);
  clearApiCache(bucket);
  if (bucket === 'bookings' || bucket === 'enquiries' || bucket === 'reviews') {
    clearApiCache('reviews');
    clearApiCache('services');
    clearApiCache('properties');
  }
}

export async function api(
  path,
  { method = 'GET', body, query, signal, skipCache = false, cacheTtlMs, timeoutMs = 25000, _retried = false } = {}
) {
  const upperMethod = String(method || 'GET').toUpperCase();
  const cleanPath = String(path).replace(/^\//, '');
  const url = buildUrl(cleanPath, query);
  const token = readToken();
  const bucket = getBucketKey(cleanPath);

  if (signal?.aborted) {
    throw makeAbortError();
  }

  // Block requests while backend rate-limit cooldown is active
  const cooldownUntil = getCooldownUntil(bucket);
  if (cooldownUntil > Date.now()) {
    throw makeRateLimitError(cooldownUntil - Date.now());
  }

  const effectiveTtl =
    upperMethod === 'GET' ? (cacheTtlMs !== undefined ? cacheTtlMs : defaultCacheTtlMs(cleanPath)) : 0;
  const cacheKey = `${token ? 'auth:' + token.slice(-10) : 'anon'}:${url.toString()}`;

  if (upperMethod === 'GET' && !skipCache && effectiveTtl > 0) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    if (cached) {
      responseCache.delete(cacheKey);
    }
  }

  const executeFetch = async (fetchSignal) => {
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const opts = { method: upperMethod, headers, credentials: 'include', signal: fetchSignal };
    if (body !== undefined) {
      if (body instanceof FormData) {
        opts.body = body;
      } else {
        headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
      }
    }

    const internalCtrl = new AbortController();
    let timedOut = false;
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            internalCtrl.abort();
          }, timeoutMs)
        : null;

    const onExternalAbort = () => internalCtrl.abort();
    if (fetchSignal) {
      if (fetchSignal.aborted) internalCtrl.abort();
      else fetchSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
    opts.signal = internalCtrl.signal;

    let response;
    try {
      response = await fetch(url.toString(), opts);
    } catch (err) {
      if (timedOut) {
        throw new Error('The server took too long to respond. Please check your connection and try again.');
      }
      if (err?.name === 'AbortError' || internalCtrl.signal.aborted) {
        throw makeAbortError();
      }
      throw new Error(
        'Cannot reach the backend. Check that the backend is running and VITE_API_BASE_URL is correct.'
      );
    } finally {
      if (timer) clearTimeout(timer);
      if (fetchSignal) fetchSignal.removeEventListener('abort', onExternalAbort);
    }

    if (response.status === 429) {
      const prev = cooldowns.get(bucket) || { streak: 0 };
      const retryMs = parseRetryAfterMs(response.headers, prev.streak);
      const nextUntil = Date.now() + retryMs;
      cooldowns.set(bucket, { until: nextUntil, streak: prev.streak + 1 });

      // If multiple buckets hit 429 within a short window, apply global browsing cooldown
      const now = Date.now();
      const activeRateLimitedBuckets = Array.from(cooldowns.entries()).filter(
        ([k, v]) => k !== '__global__' && v.until > now
      ).length;
      if (activeRateLimitedBuckets >= 2) {
        cooldowns.set('__global__', { until: nextUntil, streak: prev.streak + 1 });
      }
      notifyRateLimitChange();
      throw makeRateLimitError(retryMs);
    }

    // Attempt silent token refresh once on 401 for non-auth endpoints
    if (
      response.status === 401 &&
      !_retried &&
      !cleanPath.includes('auth/login') &&
      !cleanPath.includes('auth/google') &&
      !cleanPath.includes('auth/register') &&
      !cleanPath.includes('auth/phone/') &&
      !cleanPath.includes('admin/login') &&
      !cleanPath.includes('auth/refresh')
    ) {
      const newToken = await tryRefreshToken();
      if (newToken) {
        return api(path, { method: upperMethod, body, query, signal, skipCache: true, cacheTtlMs, _retried: true });
      }
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const err = new Error(payload?.message || payload?.error || `Request failed (${response.status}).`);
      err.status = response.status;
      throw err;
    }

    // Successful call resets any prior streak on this bucket
    if (cooldowns.has(bucket)) {
      cooldowns.delete(bucket);
      notifyRateLimitChange();
    }

    const result = payload?.data ?? payload;
    if (upperMethod === 'GET' && effectiveTtl > 0) {
      responseCache.set(cacheKey, { data: result, expiresAt: Date.now() + effectiveTtl });
    } else if (upperMethod !== 'GET') {
      invalidateForMutation(cleanPath);
    }
    return result;
  };

  // Non-GET requests execute directly without GET coalescing
  if (upperMethod !== 'GET') {
    return executeFetch(signal);
  }

  // Coalesce identical concurrent GET requests (handles StrictMode & shared data cleanly)
  const inFlightKey = `${skipCache ? 'nocache:' : ''}${cacheKey}`;
  let entry = inFlightGets.get(inFlightKey);
  if (entry?.aborted) {
    inFlightGets.delete(inFlightKey);
    entry = null;
  }
  if (!entry) {
    const sharedCtrl = new AbortController();
    const subscribers = new Set();
    const promise = executeFetch(sharedCtrl.signal).finally(() => {
      if (inFlightGets.get(inFlightKey) === entry) {
        inFlightGets.delete(inFlightKey);
      }
    });
    entry = { promise, subscribers, sharedCtrl, aborted: false, abortTimer: null };
    inFlightGets.set(inFlightKey, entry);
  }

  if (entry.abortTimer) {
    clearTimeout(entry.abortTimer);
    entry.abortTimer = null;
  }

  const subToken = {};
  entry.subscribers.add(subToken);

  return new Promise((resolve, reject) => {
    let settled = false;
    const onCallerAbort = () => {
      if (settled) return;
      settled = true;
      entry.subscribers.delete(subToken);
      if (entry.subscribers.size === 0 && !entry.aborted) {
        // Brief grace window prevents StrictMode remounts from killing an active fetch
        entry.abortTimer = setTimeout(() => {
          if (entry.subscribers.size === 0 && !entry.aborted) {
            entry.aborted = true;
            if (inFlightGets.get(inFlightKey) === entry) {
              inFlightGets.delete(inFlightKey);
            }
            entry.sharedCtrl.abort();
          }
        }, 25);
      }
      reject(makeAbortError());
    };

    if (signal) {
      if (signal.aborted) {
        onCallerAbort();
        return;
      }
      signal.addEventListener('abort', onCallerAbort, { once: true });
    }

    entry.promise
      .then((val) => {
        if (settled) return;
        settled = true;
        entry.subscribers.delete(subToken);
        if (signal) signal.removeEventListener('abort', onCallerAbort);
        resolve(val);
      })
      .catch((err) => {
        if (settled) return;
        settled = true;
        entry.subscribers.delete(subToken);
        if (signal) signal.removeEventListener('abort', onCallerAbort);
        reject(err);
      });
  });
}

export const unwrapItems = (data) =>
  Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data?.results)
    ? data.results
    : [];

export const getApiBase = () => API_BASE;
