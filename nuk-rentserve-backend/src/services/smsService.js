/**
 * SMS / Mobile OTP Delivery Service
 * NUK RentServe
 */

async function sendSmsOtp({ phone, otp, purpose = "verification" }) {
  const normalizedPhone = String(phone).replace(/\D/g, "").slice(-10);
  const message = `Your NUK RentServe OTP is ${otp}. Valid for 5 minutes. Do not share this code with anyone.`;

  if (process.env.NODE_ENV !== "production") {
    console.log(`[SMS OTP DEV] Prepared OTP delivery for +91 ${normalizedPhone} (Purpose: ${purpose})`);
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

  // Check if Fast2SMS API key is provided
  const fast2SmsKey = String(process.env.FAST2SMS_API_KEY || "").trim();
  if (fast2SmsKey) {
    try {
      const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: fast2SmsKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          route: "otp",
          variables_values: otp,
          numbers: normalizedPhone
        }),
        signal: AbortSignal.timeout(6000)
      });
      const data = await response.json();
      if (response.ok && data.return) {
        return { success: true, provider: "fast2sms" };
      }
      console.warn("[SMS OTP] Fast2SMS returned failure:", data.message || response.status);
    } catch (err) {
      console.error("[SMS OTP] Fast2SMS dispatch failed:", err.message);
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
