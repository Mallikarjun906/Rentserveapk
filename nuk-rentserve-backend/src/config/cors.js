const normalizeOrigin = (origin) =>
  String(origin || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "");

const DEFAULT_ALLOWED_ORIGINS = [
  "http://127.0.0.1:5500",
  "http://localhost:5500",
  "http://127.0.0.1:5501",
  "http://localhost:5501",
  "http://127.0.0.1:5502",
  "http://localhost:5502",
  "http://127.0.0.1:8080",
  "http://localhost:8080",
  "http://127.0.0.1:3000",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:5174",
  "http://localhost:5174",
  "http://127.0.0.1:8081",
  "http://localhost:8081",
  "http://127.0.0.1:19006",
  "http://localhost:19006",
  "https://rentserveapk.ukrentserve.workers.dev",
].map(normalizeOrigin);

function parseOriginList(rawValue) {
  return String(rawValue || "")
    .split(",")
    .map(normalizeOrigin)
    .filter((origin) => origin && origin !== "*");
}

function getAllowedOrigins() {
  const envOrigins = [
    ...parseOriginList(process.env.CLIENT_ORIGIN),
    ...parseOriginList(process.env.CORS_ORIGIN),
    ...parseOriginList(process.env.ALLOWED_ORIGINS),
  ];

  const frontendUrl = normalizeOrigin(process.env.FRONTEND_URL);
  if (frontendUrl && /^https?:\/\//i.test(frontendUrl) && frontendUrl !== "*") {
    try {
      envOrigins.push(new URL(frontendUrl).origin);
    } catch {
      // Ignore malformed FRONTEND_URL
    }
  }

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]));
}

function corsOriginValidator(origin, callback) {
  // Allow requests without an Origin header (e.g., Android app, curl, server-to-server)
  if (!origin) {
    return callback(null, true);
  }

  const normalized = normalizeOrigin(origin);
  if (getAllowedOrigins().includes(normalized)) {
    return callback(null, true);
  }

  console.error("Blocked CORS origin:", origin);
  return callback(new Error("Origin is not allowed by CORS."));
}

const corsOptions = {
  origin: corsOriginValidator,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

module.exports = {
  normalizeOrigin,
  DEFAULT_ALLOWED_ORIGINS,
  getAllowedOrigins,
  corsOriginValidator,
  corsOptions,
};
