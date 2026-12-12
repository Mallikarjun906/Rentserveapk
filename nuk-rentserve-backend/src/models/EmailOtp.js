const mongoose = require("mongoose");

const emailOtpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    purpose: {
      type: String,
      required: true,
      enum: [
        "customer-registration",
        "provider-registration",
        "driver-registration",
        "student-registration",
        "owner-registration",
        "registration",
        "login",
        "customer-login",
        "provider-login",
        "driver-login",
        "password-reset",
        "forgot-password",
        "profile-verification"
      ],
      default: "customer-registration"
    },
    otpHash: { type: String, required: true },
    verificationTokenHash: { type: String, default: "" },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    lastSentAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    verifiedAt: { type: Date, default: null },
    consumedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("EmailOtp", emailOtpSchema);
