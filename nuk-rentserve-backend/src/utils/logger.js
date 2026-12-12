const crypto = require("crypto");

const REDACT_KEYS = new Set([
  "password",
  "token",
  "accesstoken",
  "refreshtoken",
  "authorization",
  "otp",
  "secret",
  "apikey",
  "phone_email_api_key",
]);

function redactObject(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redactObject);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object") {
      out[k] = redactObject(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function writeLog(level, message, meta = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redactObject(meta),
  };

  if (process.env.NODE_ENV === "production") {
    const line = JSON.stringify(entry);
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.log(line);
  } else if (process.env.NODE_ENV !== "test") {
    const fn = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
    fn(`[${entry.level.toUpperCase()}] ${message}`, Object.keys(meta).length ? redactObject(meta) : "");
  }
}

function requestLogger(req, res, next) {
  const reqId = req.headers["x-request-id"] || crypto.randomUUID();
  req.requestId = reqId;
  res.setHeader("X-Request-Id", reqId);

  const startedAt = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    try {
      const { recordRequestMetric } = require("./metrics");
      recordRequestMetric({ statusCode: res.statusCode, durationMs });
    } catch {}
    if (req.path === "/health" || req.path === "/api/v1/health") return;
    writeLog(res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info", "http_request", {
      requestId: reqId,
      method: req.method,
      path: req.originalUrl || req.path,
      status: res.statusCode,
      durationMs,
      ip: req.ip,
    });
  });

  next();
}

module.exports = {
  info: (msg, meta) => writeLog("info", msg, meta),
  warn: (msg, meta) => writeLog("warn", msg, meta),
  error: (msg, meta) => writeLog("error", msg, meta),
  requestLogger,
};
