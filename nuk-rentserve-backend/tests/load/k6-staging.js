import http from "k6/http";
import { check, sleep } from "k6";

// SAFETY GUARD: Never run k6 load tests against live production
const BASE_URL = __ENV.STAGING_BASE_URL || "http://localhost:5000";
if (BASE_URL.includes("rentserveapk.onrender.com") || BASE_URL.includes("ukrentserve.workers.dev")) {
  throw new Error("Refusing to run k6 load tests against live production URLs. Use STAGING_BASE_URL.");
}

// Select profile via: k6 run -e PROFILE=100|500|1000|5000|10000 k6-staging.js
const PROFILE = Number(__ENV.PROFILE || 100);
const STAGES_BY_PROFILE = {
  100: [{ duration: "30s", target: 100 }, { duration: "1m", target: 100 }, { duration: "15s", target: 0 }],
  500: [{ duration: "30s", target: 250 }, { duration: "1m", target: 500 }, { duration: "30s", target: 0 }],
  1000: [{ duration: "1m", target: 500 }, { duration: "2m", target: 1000 }, { duration: "30s", target: 0 }],
  5000: [{ duration: "2m", target: 2500 }, { duration: "3m", target: 5000 }, { duration: "1m", target: 0 }],
  10000: [{ duration: "3m", target: 5000 }, { duration: "5m", target: 10000 }, { duration: "1m", target: 0 }],
};

export const options = {
  stages: STAGES_BY_PROFILE[PROFILE] || STAGES_BY_PROFILE[100],
  thresholds: {
    http_req_failed: ["rate<0.02"],
    http_req_duration: ["p(95)<800", "p(99)<1500"],
  },
};

export default function () {
  const health = http.get(`${BASE_URL}/api/v1/health`);
  check(health, { "health status 200": (r) => r.status === 200 });

  const categories = http.get(`${BASE_URL}/api/v1/categories`);
  check(categories, { "categories status 200": (r) => r.status === 200 });

  const services = http.get(`${BASE_URL}/api/v1/services?page=1&limit=10`);
  check(services, { "services status 200": (r) => r.status === 200 });

  const properties = http.get(`${BASE_URL}/api/v1/properties?page=1&limit=10`);
  check(properties, { "properties status 200": (r) => r.status === 200 });

  sleep(1);
}
