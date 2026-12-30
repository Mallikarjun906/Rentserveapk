/**
 * SMS / Mobile OTP Delivery Service
 * NUK RentServe
 */

const crypto = require("crypto");
const { normalizePhoneNumber } = require("../utils/phoneUtils");

const TEXTBEE_SEND_SMS_URL = "https://api.textbee.dev/api/v1/gateway/send-sms";
const TEXTBEE_TIMEOUT_MS = 8000;
const CONNECTOTP_SEND_URL = "https://api.connectotp.com/v1/otp";
const CONNECTOTP_TIMEOUT_MS = 8000;

async function sendViaConnectOtp({ recipientE164, otp, validMinutes = 5 }) {
  const apiKey = String(process.env.CONNECTOTP_SECRET_KEY || "").trim();
  if (!apiKey) {
    return null;
  }

  const payload = JSON.stringify({
    phone: recipientE164,
    code: String(otp),
    valid_minutes: Number(validMinutes) || 5
  });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(CONNECTOTP_SEND_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: payload,
        signal: AbortSignal.timeout(CONNECTOTP_TIMEOUT_MS)
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.ok) {
        return {
          success: true,
          provider: "connectotp",
          messageId: data?.id ? String(data.id) : ""
        };
      }

      const reason =
        data?.error?.code ||
        (response.status === 429
          ? "rate_limited"
          : response.status >= 400
            ? `http_${response.status}`
            : "malformed_response");
      console.warn(`[SMS OTP] ConnectOTP delivery rejected (${reason}).`);
      return { success: false, provider: "connectotp", reason };
    } catch (err) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      if (attempt === 0 && isTimeout) {
        console.warn("[SMS OTP] ConnectOTP request timed out; retrying once.");
        continue;
      }
      console.error("[SMS OTP] ConnectOTP dispatch failed:", err?.name || "network_error");
      return {
        success: false,
        provider: "connectotp",
        reason: isTimeout ? "timeout" : "network_error"
      };
    }
  }

  return { success: false, provider: "connectotp", reason: "timeout" };
}

async function sendViaTextBee({ recipientE164, otp }) {
  const apiKey = String(process.env.TEXTBEE_API_KEY || "").trim();
  const deviceId = String(process.env.TEXTBEE_DEVICE_ID || "").trim();
  if (!apiKey || !deviceId) {
    return null;
  }

  const idempotencyKey = crypto.randomUUID();
  const payload = JSON.stringify({
    deviceId,
    recipients: [recipientE164],
    message: `Your UK RentServe verification code is ${otp}. Do not share it.`
  });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(TEXTBEE_SEND_SMS_URL, {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey
        },
        body: payload,
        signal: AbortSignal.timeout(TEXTBEE_TIMEOUT_MS)
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.ok && data?.success === true && data?.smsBatchId) {
        return { success: true, provider: "textbee", smsBatchId: String(data.smsBatchId) };
      }

      const reason =
        response.status === 429
          ? "rate_limited"
          : response.status >= 400
            ? `http_${response.status}`
            : "malformed_response";
      console.warn(`[SMS OTP] TextBee delivery rejected (${reason}).`);
      return { success: false, provider: "textbee", reason };
    } catch (err) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      if (attempt === 0 && isTimeout) {
        console.warn("[SMS OTP] TextBee request timed out; retrying once with same Idempotency-Key.");
        continue;
      }
      console.error("[SMS OTP] TextBee dispatch failed:", err?.name || "network_error");
      return { success: false, provider: "textbee", reason: isTimeout ? "timeout" : "network_error" };
    }
  }

  return { success: false, provider: "textbee", reason: "timeout" };
}

async function sendSmsOtp({ phone, otp, purpose = "verification", validMinutes = 5 }) {
  const { phoneNumber: normalizedPhone, normalizedPhoneNumber: recipientE164 } =
    normalizePhoneNumber("+91", phone);
  const message = `Your UK RentServe verification code is ${otp}. Do not share it.`;

  if (process.env.NODE_ENV !== "production") {
    console.log(`[SMS OTP DEV] Prepared OTP delivery (Purpose: ${purpose})`);
  }

  // Primary SMS Gateway: ConnectOTP (when configured)
  const connectOtpResult = await sendViaConnectOtp({ recipientE164, otp, validMinutes });
  if (connectOtpResult?.success) {
    return connectOtpResult;
  }

  // Secondary SMS Gateway: TextBee.dev
  const textbeeResult = await sendViaTextBee({ recipientE164, otp });
  if (textbeeResult) {
    if (textbeeResult.success) {
      return textbeeResult;
    }
  }

  // Check if Phone.Email private API Key is provided for OTP SMS dispatch
  const phoneEmailKey = String(process.env.PHONE_EMAIL_API_KEY || "").trim();
  if (phoneEmailKey) {
    try {
      const response = await fetch("https://api.phone.email/v1/sendmail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          apiKey: phoneEmailKey,
          fromCountryCode: "+91",
          fromPhoneNo: process.env.ADMIN_PHONE || "9999999999",
          toCountrycode: "91",
          toPhoneNo: normalizedPhone,
          subject: "UK RentServe Verification OTP",
          tinyFlag: true,
          messageBody: Buffer.from(`Your NUK RentServe verification code is ${otp}. Valid for 5 minutes.`).toString("base64")
        }),
        signal: AbortSignal.timeout(6000)
      });
      if (response.ok) {
        return { success: true, provider: "phone.email" };
      }
      console.warn("[SMS OTP] Phone.email returned status:", response.status);
    } catch (err) {
      console.warn("[SMS OTP] Phone.email direct dispatch notice:", err.message);
    }
  }

  // Check if Twilio is configured
  const twilioSid = String(process.env.TWILIO_ACCOUNT_SID || "").trim();
  const twilioToken = String(process.env.TWILIO_AUTH_TOKEN || "").trim();
  const twilioFrom = String(process.env.TWILIO_PHONE_NUMBER || "").trim();
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
      const body = new URLSearchParams({
        From: twilioFrom,
        To: `+91${normalizedPhone}`,
        Body: message
      });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: body.toString(),
        signal: AbortSignal.timeout(6000)
      });
      if (res.ok) {
        return { success: true, provider: "twilio" };
      }
      console.warn("[SMS OTP] Twilio dispatch returned non-200 status:", res.status);
    } catch (err) {
      console.error("[SMS OTP] Twilio dispatch failed:", err.message);
    }
  }

  if (process.env.NODE_ENV !== "production") {
    return { success: true, provider: "console" };
  }

  return { success: false, provider: "none" };
}

module.exports = {
  sendSmsOtp
};
