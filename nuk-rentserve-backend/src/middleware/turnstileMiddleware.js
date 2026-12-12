const ApiError = require("../utils/ApiError");
const { CircuitBreaker } = require("../utils/resilience");

const turnstileBreaker = new CircuitBreaker({
  name: "cloudflare-turnstile",
  failureThreshold: 5,
  resetTimeoutMs: 30000,
});

async function verifyTurnstile(req, res, next) {
  const secretKey = String(process.env.TURNSTILE_SECRET_KEY || "").trim();
  // Optional: only enforced when TURNSTILE_SECRET_KEY is configured
  if (!secretKey) return next();

  const token = String(
    req.body?.turnstileToken || req.body?.["cf-turnstile-response"] || req.headers["x-turnstile-token"] || ""
  ).trim();

  if (!token) {
    return next(new ApiError(400, "Bot verification (Turnstile) token is required."));
  }

  try {
    const outcome = await turnstileBreaker.execute(async () => {
      const form = new URLSearchParams({
        secret: secretKey,
        response: token,
        remoteip: req.ip || "",
      });

      const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
        signal: AbortSignal.timeout(5000),
      });
      return response.json();
    });

    if (!outcome?.success) {
      return next(new ApiError(403, "Bot verification failed. Please retry."));
    }
    return next();
  } catch {
    if (process.env.NODE_ENV === "production") {
      return next(new ApiError(503, "Verification service temporarily unavailable."));
    }
    return next();
  }
}

module.exports = { verifyTurnstile };
