const { sendSmsOtp } = require("../src/services/smsService");

describe("TextBee.dev SMS OTP Gateway Integration", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.NODE_ENV = "production";
    delete process.env.CONNECTOTP_SECRET_KEY;
    delete process.env.PHONE_EMAIL_API_KEY;
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_PHONE_NUMBER;
    process.env.TEXTBEE_API_KEY = "tb_test_api_key";
    process.env.TEXTBEE_DEVICE_ID = "tb_test_device_id";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test("1. Sends valid TextBee request with normalized +91 phone, headers, and Idempotency-Key", async () => {
    let capturedUrl;
    let capturedOptions;
    global.fetch = jest.fn(async (url, opts) => {
      capturedUrl = url;
      capturedOptions = opts;
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, smsBatchId: "batch_001" }),
      };
    });

    const res = await sendSmsOtp({ phone: "9876543210", otp: "654321", purpose: "customer-login" });

    expect(res).toEqual({ success: true, provider: "textbee", smsBatchId: "batch_001" });
    expect(capturedUrl).toBe("https://api.textbee.dev/api/v1/gateway/send-sms");
    expect(capturedOptions.method).toBe("POST");
    expect(capturedOptions.headers["x-api-key"]).toBe("tb_test_api_key");
    expect(capturedOptions.headers["Content-Type"]).toBe("application/json");
    expect(capturedOptions.headers["Idempotency-Key"]).toBeTruthy();

    const body = JSON.parse(capturedOptions.body);
    expect(body).toEqual({
      deviceId: "tb_test_device_id",
      recipients: ["+919876543210"],
      message: "Your UK RentServe verification code is 654321. Do not share it.",
    });
  });

  test("2. Fails closed on TextBee API rejection (401/429)", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 429,
      json: async () => ({ success: false, message: "Rate limit exceeded" }),
    }));

    const res = await sendSmsOtp({ phone: "9876543210", otp: "111222" });
    warnSpy.mockRestore();

    expect(res).toEqual({ success: false, provider: "none" });
  });

  test("3. Retries once on timeout using the exact same Idempotency-Key and payload", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const seenKeys = [];
    const seenBodies = [];

    global.fetch = jest
      .fn()
      .mockImplementationOnce(async (_url, opts) => {
        seenKeys.push(opts.headers["Idempotency-Key"]);
        seenBodies.push(opts.body);
        const err = new Error("Request timed out");
        err.name = "TimeoutError";
        throw err;
      })
      .mockImplementationOnce(async (_url, opts) => {
        seenKeys.push(opts.headers["Idempotency-Key"]);
        seenBodies.push(opts.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({ success: true, smsBatchId: "batch_retry_ok" }),
        };
      });

    const res = await sendSmsOtp({ phone: "+91 9876543210", otp: "777888" });
    warnSpy.mockRestore();

    expect(res).toEqual({ success: true, provider: "textbee", smsBatchId: "batch_retry_ok" });
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBe(seenKeys[1]);
    expect(seenBodies[0]).toBe(seenBodies[1]);
  });

  test("4. Rejects malformed response missing smsBatchId", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    }));

    const res = await sendSmsOtp({ phone: "9876543210", otp: "333444" });
    warnSpy.mockRestore();

    expect(res).toEqual({ success: false, provider: "none" });
  });

  test("5. Fails closed in production when TEXTBEE_API_KEY or TEXTBEE_DEVICE_ID is missing", async () => {
    delete process.env.TEXTBEE_API_KEY;
    const res = await sendSmsOtp({ phone: "9876543210", otp: "999000" });
    expect(res).toEqual({ success: false, provider: "none" });
  });
});
