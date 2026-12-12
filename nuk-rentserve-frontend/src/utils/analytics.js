const CONSENT_STORAGE_KEY = "ukrs_cookie_consent";

export function hasAnalyticsConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.analytics === true || parsed === "all");
  } catch {
    return false;
  }
}

/**
 * Privacy-conscious analytics event dispatcher.
 * Never transmits PII (phone, email, OTP, password, tokens) and respects cookie consent.
 */
export function trackEvent(eventName, params = {}) {
  if (!hasAnalyticsConsent()) return false;

  const safeParams = {};
  const blocked = new Set(["phone", "email", "password", "otp", "token", "aadhaar"]);
  for (const [k, v] of Object.entries(params || {})) {
    if (!blocked.has(k.toLowerCase())) {
      safeParams[k] = typeof v === "string" ? v.slice(0, 100) : v;
    }
  }

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", eventName, safeParams);
  }
  return true;
}
