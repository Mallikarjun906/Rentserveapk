let sentryInstance = null;

function initMonitoring() {
  const dsn = String(process.env.SENTRY_DSN || "").trim();
  if (!dsn) {
    return { enabled: false, provider: "none" };
  }

  try {
    // Optional dependency: loads only if @sentry/node is installed
    const Sentry = require("@sentry/node");
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV || "development",
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0.1),
    });
    sentryInstance = Sentry;
    return { enabled: true, provider: "sentry" };
  } catch {
    return { enabled: false, provider: "sentry_not_installed" };
  }
}

function captureException(err, context = {}) {
  if (!sentryInstance || !err) return;
  try {
    sentryInstance.captureException(err, { extra: context });
  } catch {
    // Never let monitoring failure crash request handling
  }
}

module.exports = { initMonitoring, captureException };
