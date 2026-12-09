const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ProviderApplication = require("../models/ProviderApplication");
const ServiceProvider = require("../models/ServiceProvider");
const ApiError = require("../utils/ApiError");
const { buildLoginIdentifierQuery } = require("./phoneUtils");

/**
 * Syncs legacy/stale provider and customer approvalStatus flags safely with verified records.
 * Never weakens provider approval enforcement for genuinely pending/rejected/suspended accounts.
 * @param {import("mongoose").Document} user
 */
async function syncEffectiveApprovalStatus(user) {
  if (!user) return;

  if (user.role === "customer" && !["rejected", "suspended"].includes(user.approvalStatus)) {
    if (user.approvalStatus !== "approved") {
      user.approvalStatus = "approved";
      await User.updateOne({ _id: user._id }, { $set: { approvalStatus: "approved" } }).catch(() => {});
    }
    return;
  }

  if (user.role === "provider") {
    if (user.approvalStatus === "suspended" || user.approvalStatus === "rejected") {
      return;
    }
    if (user.approvalStatus !== "approved") {
      const [app, sp] = await Promise.all([
        ProviderApplication.findOne({ userId: user._id }).select("status reviewNote").lean(),
        ServiceProvider.findOne({ userId: user._id }).select("verificationStatus reviewNote").lean()
      ]);

      if (app?.status === "approved" || sp?.verificationStatus === "verified") {
        user.approvalStatus = "approved";
        await User.updateOne({ _id: user._id }, { $set: { approvalStatus: "approved" } }).catch(() => {});
      } else if (app?.status === "rejected" || sp?.verificationStatus === "rejected") {
        user.approvalStatus = "rejected";
        user.rejectionReason = user.rejectionReason || app?.reviewNote || sp?.reviewNote || "";
        await User.updateOne(
          { _id: user._id },
          { $set: { approvalStatus: "rejected", rejectionReason: user.rejectionReason } }
        ).catch(() => {});
      }
    }
  }
}

/**
 * Authenticates an email or mobile login identifier + password cleanly,
 * handling duplicate-phone multi-role records safely without false rejections.
 *
 * @param {string} loginId
 * @param {string} password
 * @param {{ mode?: "general" | "provider" | "admin", invalidMessage?: string, otpMessage?: string }} [options]
 */
async function authenticateWithPassword(loginId, password, options = {}) {
  const {
    mode = "general",
    invalidMessage = "Invalid email or password.",
    otpMessage = "This account uses Mobile OTP or Google Sign-In. Please log in with OTP or use Forgot Password to set a password."
  } = options;

  const candidates = await User.find(buildLoginIdentifierQuery(loginId)).select(
    "+password +refreshTokenHash"
  );

  if (!candidates || candidates.length === 0) {
    throw new ApiError(401, invalidMessage);
  }

  const passwordMatches = [];
  for (const candidate of candidates) {
    if (candidate.password && (await bcrypt.compare(password, candidate.password))) {
      passwordMatches.push(candidate);
    }
  }

  if (passwordMatches.length === 0) {
    if (candidates.every((c) => !c.password)) {
      throw new ApiError(401, otpMessage);
    }
    throw new ApiError(401, invalidMessage);
  }

  for (const matched of passwordMatches) {
    await syncEffectiveApprovalStatus(matched);
  }

  if (passwordMatches.length === 1) {
    return passwordMatches[0];
  }

  if (mode === "admin") {
    return (
      passwordMatches.find((u) => u.isActive && u.role === "admin") ||
      passwordMatches.find((u) => u.role === "admin") ||
      passwordMatches[0]
    );
  }

  if (mode === "provider") {
    return (
      passwordMatches.find((u) => u.isActive && u.role === "provider" && u.approvalStatus === "approved") ||
      passwordMatches.find((u) => u.isActive && u.role === "provider") ||
      passwordMatches.find((u) => u.isActive && u.role === "admin") ||
      passwordMatches[0]
    );
  }

  // General login: prefer active approved/customer accounts when multiple accounts share one phone number
  return (
    passwordMatches.find((u) => u.isActive && u.role === "customer") ||
    passwordMatches.find(
      (u) =>
        u.isActive &&
        (["owner", "driver", "student", "admin"].includes(u.role) ||
          (u.role === "provider" && u.approvalStatus === "approved"))
    ) ||
    passwordMatches.find((u) => u.isActive) ||
    passwordMatches[0]
  );
}

module.exports = {
  syncEffectiveApprovalStatus,
  authenticateWithPassword
};
