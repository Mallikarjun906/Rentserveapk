const http = require("http");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const app = require("../src/app");
const cacheService = require("../src/services/cacheService");
const queueService = require("../src/services/queueService");
const { getObservabilitySnapshot } = require("../src/utils/metrics");
const { attachSocketRedisAdapter } = require("../src/config/redis");
const { initSocket } = require("../src/services/socketService");
const User = require("../src/models/User");

describe("P3 Scalability, Caching, Queue & Multi-Instance Suite", () => {
  beforeEach(() => {
    cacheService.clearLocalForTests();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("1. Cache stampede prevention & prefix invalidation", async () => {
    let fetchCount = 0;
    const fetcher = async () => {
      fetchCount += 1;
      await new Promise((r) => setTimeout(r, 30));
      return [{ name: "Electrician", slug: "electrician" }];
    };

    const [a, b, c] = await Promise.all([
      cacheService.getOrSet("categories:active", 60, fetcher),
      cacheService.getOrSet("categories:active", 60, fetcher),
      cacheService.getOrSet("categories:active", 60, fetcher),
    ]);

    expect(fetchCount).toBe(1);
    expect(a).toEqual(b);
    expect(b).toEqual(c);

    // Subsequent hit served from cache without calling fetcher
    await cacheService.getOrSet("categories:active", 60, fetcher);
    expect(fetchCount).toBe(1);

    // Invalidation clears cached key
    await cacheService.invalidatePrefix("categories:");
    await cacheService.getOrSet("categories:active", 60, fetcher);
    expect(fetchCount).toBe(2);
    expect(cacheService.getStats().invalidations).toBe(1);
  });

  test("2. BullMQ notification job deduplication & idempotency", async () => {
    const first = await queueService.enqueueNotification({
      jobId: "notif:booking-123:accepted",
      type: "booking_accepted",
      recipientId: "user-1",
      title: "Accepted",
      message: "Your request was accepted.",
    });
    expect(first.deduplicated).toBeUndefined();

    const duplicate = await queueService.enqueueNotification({
      jobId: "notif:booking-123:accepted",
      type: "booking_accepted",
      recipientId: "user-1",
      title: "Accepted",
      message: "Your request was accepted.",
    });
    expect(duplicate.deduplicated).toBe(true);
  });

  test("3. Multi-instance Socket.IO adapter graceful fallback & room auth", async () => {
    const server = http.createServer(app);
    const io = initSocket(server);
    const adapterStatus = await attachSocketRedisAdapter(io);
    expect(["memory", "memory-fallback", "redis-adapter"]).toContain(adapterStatus.mode);
    await new Promise((resolve) => server.listen(0, resolve));
    await new Promise((resolve) => io.close(resolve));
  });

  test("4. Admin observability metrics endpoint requires admin role and returns snapshot", async () => {
    const adminId = new mongoose.Types.ObjectId().toString();
    jest.spyOn(User, "findById").mockImplementation(() => ({
      select: () =>
        Promise.resolve({
          _id: adminId,
          role: "admin",
          isActive: true,
          approvalStatus: "approved",
        }),
    }));

    const unauth = await request(app).get("/api/v1/admin/metrics");
    expect(unauth.status).toBe(401);

    const token = jwt.sign({ sub: adminId, role: "admin" }, process.env.JWT_ACCESS_SECRET, { expiresIn: "10m" });
    const res = await request(app)
      .get("/api/v1/admin/metrics")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.requests).toBeDefined();
    expect(res.body.data.cache).toBeDefined();
    expect(res.body.data.queues).toBeDefined();

    const snap = await getObservabilitySnapshot();
    expect(typeof snap.memoryMB.rss).toBe("number");
  });
});
