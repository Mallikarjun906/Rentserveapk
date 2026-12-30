const dotenv = require("dotenv");

dotenv.config();

function validateEnv() {
  const required = ["MONGODB_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  if (process.env.JWT_ACCESS_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32) {
    throw new Error("JWT secrets must each be at least 32 characters long.");
  }
  if (process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
    throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct values.");
  }
  if (process.env.NODE_ENV === "production") {
    const prodRequired = ["CLIENT_ORIGIN"];
    const prodMissing = prodRequired.filter((key) => !process.env[key] || !String(process.env[key]).trim());
    if (prodMissing.length) {
      throw new Error(`Missing required production environment variables: ${prodMissing.join(", ")}`);
    }

    // Warn rather than aborting startup if an optional or alternative auth provider is omitted
    const hasSmsProvider = Boolean(
      String(process.env.CONNECTOTP_SECRET_KEY || "").trim() ||
      (String(process.env.TEXTBEE_API_KEY || "").trim() &&
        String(process.env.TEXTBEE_DEVICE_ID || "").trim()) ||
      String(process.env.PHONE_EMAIL_API_KEY || "").trim() ||
      (
        String(process.env.TWILIO_ACCOUNT_SID || "").trim() &&
        String(process.env.TWILIO_AUTH_TOKEN || "").trim() &&
        String(process.env.TWILIO_PHONE_NUMBER || "").trim()
      )
    );
    if (!hasSmsProvider) {
      console.warn("[STARTUP] No SMS OTP provider configured (CONNECTOTP_SECRET_KEY, TEXTBEE_API_KEY + TEXTBEE_DEVICE_ID, PHONE_EMAIL_API_KEY, or TWILIO_*). Mobile OTP send endpoints will fail closed.");
    }
    if (!String(process.env.GOOGLE_CLIENT_ID || "").trim()) {
      console.warn("[STARTUP] GOOGLE_CLIENT_ID is not set; Google OAuth sign-in requests will be disabled.");
    }
    if (process.env.SHOW_DEV_OTP === "true") {
      console.warn("[SECURITY] SHOW_DEV_OTP=true is ignored in production.");
    }
  }
}

module.exports = { validateEnv };
