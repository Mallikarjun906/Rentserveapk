import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.sessionStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

const {
  api,
  clearApiCache,
  getApiBase,
  getRateLimitRemainingMs,
  RATE_LIMIT_MESSAGE,
  resetApiStateForTests,
} = await import('../src/services/api.js');

const originalFetch = globalThis.fetch;

beforeEach(() => {
  store.clear();
  resetApiStateForTests();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('uses production HTTPS API base when Vite env is absent', () => {
  assert.equal(getApiBase(), 'https://rentserveapk.onrender.com/api/v1');
  assert.ok(!getApiBase().includes('localhost'));
});

test('coalesces concurrent identical GET calls (e.g. StrictMode double mount)', async () => {
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount += 1;
    await new Promise((r) => setTimeout(r, 20));
    return new Response(JSON.stringify({ data: [{ id: 'cat1', name: 'Electrician' }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const [r1, r2] = await Promise.all([api('categories'), api('categories')]);
  assert.equal(fetchCount, 1);
  assert.deepEqual(r1, r2);
  assert.equal(r1[0].name, 'Electrician');
});

test('keeps shared GET request alive if only one subscriber aborts', async () => {
  let fetchCount = 0;
  let aborted = false;
  globalThis.fetch = async (_url, opts) => {
    fetchCount += 1;
    opts.signal.addEventListener('abort', () => {
      aborted = true;
    });
    await new Promise((r) => setTimeout(r, 30));
    return new Response(JSON.stringify({ data: [{ _id: 'p1', title: 'House' }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const c1 = new AbortController();
  const c2 = new AbortController();

  const p1 = api('properties', { query: { limit: 6 }, signal: c1.signal });
  const p2 = api('properties', { query: { limit: 6 }, signal: c2.signal });
  c1.abort();

  await assert.rejects(p1, { name: 'AbortError' });
  const data2 = await p2;
  assert.equal(fetchCount, 1);
  assert.equal(aborted, false);
  assert.equal(data2[0]._id, 'p1');
});

test('gracefully survives React StrictMode unmount+remount without cancelling active fetch', async () => {
  let fetchCount = 0;
  let aborted = false;
  globalThis.fetch = async (_url, opts) => {
    fetchCount += 1;
    opts.signal.addEventListener('abort', () => {
      aborted = true;
    });
    await new Promise((r) => setTimeout(r, 40));
    return new Response(JSON.stringify({ data: [{ _id: 's1', title: 'Electrician' }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const mount1 = new AbortController();
  const p1 = api('services', { query: { limit: 6 }, signal: mount1.signal });
  mount1.abort(); // StrictMode unmount cleanup

  // Remount happens within same tick / < 25ms
  const mount2 = new AbortController();
  const p2 = api('services', { query: { limit: 6 }, signal: mount2.signal });

  await assert.rejects(p1, { name: 'AbortError' });
  const data2 = await p2;
  assert.equal(fetchCount, 1);
  assert.equal(aborted, false);
  assert.equal(data2[0]._id, 's1');
});

test('caches public categories across calls and invalidates on mutation', async () => {
  let fetchCount = 0;
  globalThis.fetch = async (_url, opts) => {
    fetchCount += 1;
    if (opts.method === 'POST') {
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 201 });
    }
    return new Response(JSON.stringify({ data: [{ name: 'Plumber' }] }), { status: 200 });
  };

  await api('categories');
  await api('categories');
  assert.equal(fetchCount, 1);

  await api('categories', { method: 'POST', body: { name: 'Carpenter' } });
  await api('categories');
  assert.equal(fetchCount, 3);
});

test('enforces HTTP 429 cooldown with Retry-After and blocks repeat fetches during cooldown', async () => {
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount += 1;
    return new Response(JSON.stringify({ message: 'Too many requests' }), {
      status: 429,
      headers: { 'Retry-After': '10', 'Content-Type': 'application/json' },
    });
  };

  await assert.rejects(api('services', { query: { limit: 6 } }), (err) => {
    assert.equal(err.status, 429);
    assert.equal(err.isRateLimited, true);
    assert.equal(err.message, RATE_LIMIT_MESSAGE);
    return true;
  });

  assert.equal(fetchCount, 1);
  assert.ok(getRateLimitRemainingMs('services') > 0);

  // Subsequent call while rate limit is active must NOT touch fetch()
  await assert.rejects(api('services', { query: { limit: 6 } }), (err) => {
    assert.equal(err.status, 429);
    assert.equal(err.message, RATE_LIMIT_MESSAGE);
    return true;
  });
  assert.equal(fetchCount, 1);

  clearApiCache();
});
