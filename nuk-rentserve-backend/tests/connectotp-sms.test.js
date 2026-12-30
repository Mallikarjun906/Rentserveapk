const { sendSmsOtp } = require("../src/services/smsService");

describe("ConnectOTP SMS OTP Gateway Integration", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.NODE_ENV = "production";
    delete process.env.TEXTBEE_API_KEY;
    delete process.env.TEXTBEE_DEVICE_ID;
    delete process.env.PHONE_EMAIL_API_KEY;
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_PHONE_NUMBER;
    process.env.CONNECTOTP_SECRET_KEY = "sk_test_connectotp_dummy";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test("1. Sends valid ConnectOTP request with +91 E.164 phone, code, and valid_minutes", async () => {
    let capturedUrl;
    let capturedOptions;
    global.fetch = jest.fn(async (url, opts) => {
      capturedUrl = url;
      capturedOptions = opts;
      return {
        ok: true,
        status: 200,
        json: async () => ({ id: "msg_connectotp_001" }),
      };
    });

    const res = await sendSmsOtp({ phone: "9876543210", otp: "654321", purpose: "customer-login" });

    expect(res).toEqual({ success: true, provider: "connectotp", messageId: "msg_connectotp_001" });
    expect(capturedUrl).toBe("https://api.connectotp.com/v1/otp");
    expect(capturedOptions.method).toBe("POST");
    expect(capturedOptions.headers.Authorization).toBe("Bearer sk_test_connectotp_dummy");
    expect(capturedOptions.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(capturedOptions.body)).toEqual({
      phone: "+919876543210",
      code: "654321",
      valid_minutes: 5,
    });
  });

  test("2. Fails closed in production when ConnectOTP rejects and no fallback succeeds", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: { code: "invalid_phone" } }),
    }));

    const res = await sendSmsOtp({ phone: "9876543210", otp: "111222" });
    warnSpy.mockRestore();

    expect(res).toEqual({ success: false, provider: "none" });
  });

  test("3. Retries once on timeout", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    global.fetch = jest
      .fn()
      .mockImplementationOnce(async () => {
        const err = new Error("Timed out");
        err.name = "TimeoutError";
        throw err;
      })
      .mockImplementationOnce(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ id: "msg_retry_ok" }),
      }));

    const res = await sendSmsOtp({ phone: "+91 9876543210", otp: "445566" });
    warnSpy.mockRestore();

    expect(res).toEqual({ success: true, provider: "connectotp", messageId: "msg_retry_ok" });
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
