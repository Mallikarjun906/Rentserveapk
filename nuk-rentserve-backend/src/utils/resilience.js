class CircuitBreaker {
  constructor({ name = "external", failureThreshold = 5, resetTimeoutMs = 30000 } = {}) {
    this.name = name;
    this.failureThreshold = failureThreshold;
    this.resetTimeoutMs = resetTimeoutMs;
    this.failures = 0;
    this.state = "CLOSED";
    this.openedAt = 0;
  }

  canExecute() {
    if (this.state === "CLOSED") return true;
    if (Date.now() - this.openedAt >= this.resetTimeoutMs) {
      this.state = "HALF_OPEN";
      return true;
    }
    return false;
  }

  recordSuccess() {
    this.failures = 0;
    this.state = "CLOSED";
  }

  recordFailure() {
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.state = "OPEN";
      this.openedAt = Date.now();
    }
  }

  async execute(fn) {
    if (!this.canExecute()) {
      const err = new Error(`Circuit breaker '${this.name}' is OPEN.`);
      err.code = "CIRCUIT_OPEN";
      throw err;
    }
    try {
      const result = await fn();
      this.recordSuccess();
      return result;
    } catch (err) {
      this.recordFailure();
      throw err;
    }
  }
}

async function withRetry(fn, { retries = 2, delayMs = 250, shouldRetry = () => true } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      if (attempt >= retries || !shouldRetry(err)) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, delayMs * (attempt + 1)));
    }
  }
  throw lastError;
}

module.exports = { CircuitBreaker, withRetry };
