const http = require("http");
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { initSocket } = require("../src/services/socketService");
const { getAllowedOrigins } = require("../src/config/cors");

describe("Production CORS & Socket.IO Configuration", () => {
  const originalClientOrigin = process.env.CLIENT_ORIGIN;
  const originalCorsOrigin = process.env.CORS_ORIGIN;
  const originalAllowedOrigins = process.env.ALLOWED_ORIGINS;
  const originalFrontendUrl = process.env.FRONTEND_URL;
  const originalReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");

  beforeAll(() => {
    Object.defineProperty(mongoose.connection, "readyState", {
      get: () => 1,
      configurable: true,
    });
  });

  afterAll(() => {
    if (originalReadyStateDesc) {
      Object.defineProperty(mongoose.connection, "readyState", originalReadyStateDesc);
    } else {
      delete mongoose.connection.readyState;
    }
  });

  afterEach(() => {
    process.env.CLIENT_ORIGIN = originalClientOrigin;
    process.env.CORS_ORIGIN = originalCorsOrigin;
    process.env.ALLOWED_ORIGINS = originalAllowedOrigins;
    process.env.FRONTEND_URL = originalFrontendUrl;
  });

  test("allows Cloudflare Workers production origin on GET requests", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://rentserveapk.ukrentserve.workers.dev");

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(
      "https://rentserveapk.ukrentserve.workers.dev"
    );
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  test("handles OPTIONS preflight requests for Cloudflare Workers origin", async () => {
    const res = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", "https://rentserveapk.ukrentserve.workers.dev")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "Content-Type,Authorization");

    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe(
      "https://rentserveapk.ukrentserve.workers.dev"
    );
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
    expect(res.headers["access-control-allow-methods"]).toContain("POST");
    expect(res.headers["access-control-allow-headers"]).toContain("Authorization");
  });

  test("preserves existing local origins and Android requests without Origin header", async () => {
    const androidRes = await request(app).get("/api/v1/health");
    expect(androidRes.status).toBe(200);
    expect(androidRes.headers["access-control-allow-origin"]).toBeUndefined();

    for (const origin of [
      "http://localhost:5173",
      "http://localhost:8081",
      "http://127.0.0.1:19006",
    ]) {
      const res = await request(app).get("/api/v1/health").set("Origin", origin);
      expect(res.status).toBe(200);
      expect(res.headers["access-control-allow-origin"]).toBe(origin);
    }
  });

  test("reads Render CLIENT_ORIGIN dynamically and ignores wildcard *", async () => {
    process.env.CLIENT_ORIGIN =
      " https://custom.ukrentserve.com/ , * , https://app.ukrentserve.com ";

    expect(getAllowedOrigins()).toContain("https://custom.ukrentserve.com");
    expect(getAllowedOrigins()).toContain("https://app.ukrentserve.com");
    expect(getAllowedOrigins()).not.toContain("*");

    const allowedRes = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://custom.ukrentserve.com");
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers["access-control-allow-origin"]).toBe(
      "https://custom.ukrentserve.com"
    );
  });

  test("blocks unauthorized origins without using wildcard CORS", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      const res = await request(app)
        .get("/api/v1/health")
        .set("Origin", "https://unauthorized.example.com");

      expect(res.status).toBe(500);
      expect(res.headers["access-control-allow-origin"]).toBeUndefined();
      expect(res.body.message).toBe("Origin is not allowed by CORS.");
    } finally {
      consoleSpy.mockRestore();
    }
  });

  test("configures Socket.IO CORS without wildcard", async () => {
    const server = http.createServer(app);
    const io = initSocket(server);
    await new Promise((resolve) => server.listen(0, resolve));

    try {
      const allowedRes = await request(server)
        .get("/socket.io/?EIO=4&transport=polling")
        .set("Origin", "https://rentserveapk.ukrentserve.workers.dev");

      expect(allowedRes.status).toBe(200);
      expect(allowedRes.headers["access-control-allow-origin"]).toBe(
        "https://rentserveapk.ukrentserve.workers.dev"
      );
      expect(allowedRes.headers["access-control-allow-credentials"]).toBe("true");
      expect(allowedRes.headers["access-control-allow-origin"]).not.toBe("*");

      const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
      try {
        const blockedRes = await request(server)
          .get("/socket.io/?EIO=4&transport=polling")
          .set("Origin", "https://unauthorized.example.com");

        expect(blockedRes.headers["access-control-allow-origin"]).toBeUndefined();
      } finally {
        consoleSpy.mockRestore();
      }
    } finally {
      await new Promise((resolve) => io.close(resolve));
    }
  });
});
