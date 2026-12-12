
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");

const User = require("../models/User");
const EmailOtp = require("../models/EmailOtp");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const googleClient = new OAuth2Client();

function createAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m" }
  );
}

function createRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, type: "refresh" },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

const AuditLog = require("../models/AuditLog");
const { buildPhoneQuery, buildLoginIdentifierQuery } = require("../utils/phoneUtils");
const { authenticateWithPassword } = require("../utils/authLookup");

function sessionUser(user) {
  return {
    id: user.id || user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || user.phoneNumber || "",
    phoneCountryCode: user.phoneCountryCode || "+91",
    phoneNumber: user.phoneNumber || user.phone || "",
    normalizedPhoneNumber: user.normalizedPhoneNumber || "",
    phoneVerified: Boolean(user.phoneVerified),
    phoneVerifiedAt: user.phoneVerifiedAt || null,
    profileCompleted: Boolean(user.profileCompleted),
    role: user.role,
    location: user.location,
    approvalStatus: user.approvalStatus,
    registrationStatus: user.registrationStatus || user.approvalStatus,
    rejectionReason: user.rejectionReason || "",
    profileImage: user.profileImage || { url: "" }
  };
}

async function createSession(user) {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return { user: sessionUser(user), accessToken, refreshToken };
}

/* Traditional registration */
const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.body;
  const location = req.body.location || req.body.city || "Bagalkot";

  if (!name || !email || !phone || !password || !location) {
    throw new ApiError(
      400,
      "name, email, phone, password and location are required."
    );
  }

  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    throw new ApiError(400, "Password must contain 8–72 characters.");
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(409, "Email is already registered.");
  }

  // Never allow public registration to create privileged accounts.
  const safeRole =
    role === "owner" || role === "propertyOwner" ? "owner" : "customer";

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email: normalizedEmail,
    phone,
    password: hashedPassword,
    role: safeRole,
    location
  });

  const session = await createSession(user);

  return res.status(201).json(
    new ApiResponse(201, session, "Registration successful.")
  );
});

/* Traditional email/mobile and password login */
const login = asyncHandler(async (req, res) => {
  const rawLogin = req.body.identifier ?? req.body.email ?? req.body.login ?? "";
  const password = req.body.password;
  if (typeof rawLogin !== "string" || typeof password !== "string") {
    throw new ApiError(400, "Email/mobile number and password must be valid text.");
  }
  const loginId = rawLogin.trim();

  if (!loginId || !password) {
    throw new ApiError(400, "Email/mobile number and password are required.");
  }

  const user = await authenticateWithPassword(loginId, password, {
    mode: "general",
    invalidMessage: "Invalid email or password.",
    otpMessage:
      "This account uses Mobile OTP or Google Sign-In. Please log in with OTP or use Forgot Password to set a password."
  });

  if (!user.isActive) {
    throw new ApiError(403, "Account is inactive.");
  }

  if (user.role === "admin") {
    throw new ApiError(403, "Administrators must sign in through the dedicated admin login portal.");
  }

  // Approval status validation for all moderated roles
  if (["provider", "driver", "student"].includes(user.role)) {
    const roleLabel =
      user.role === "provider"
        ? "provider"
        : user.role === "driver"
          ? "driver"
          : "student partner";

    if (user.approvalStatus === "pending") {
      throw new ApiError(
        403,
        "Your registration is under review. Please wait for admin approval."
      );
    }
    if (user.approvalStatus === "rejected") {
      const reason = user.rejectionReason ? ` Reason: ${user.rejectionReason}` : "";
      throw new ApiError(
        403,
        `Your ${roleLabel} registration was rejected by administrator.${reason} You may resubmit documents.`
      );
    }
    if (user.approvalStatus === "suspended") {
      throw new ApiError(
        403,
        `Your ${roleLabel} account has been suspended. Please contact support.`
      );
    }
    if (user.approvalStatus !== "approved") {
      throw new ApiError(
        403,
        "Your registration is under review. Please wait for admin approval."
      );
    }
  }

  const session = await createSession(user);

  return res.json(new ApiResponse(200, session, "Login successful."));
});

const GOOGLE_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

function getAllowedGoogleAudiences() {
  const rawValues = [
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_WEB_CLIENT_ID,
    process.env.VITE_GOOGLE_CLIENT_ID,
    process.env.GOOGLE_ANDROID_CLIENT_ID,
    process.env.GOOGLE_IOS_CLIENT_ID,
    process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID
  ];

  const normalized = rawValues
    .flatMap((val) => String(val || "").split(","))
    .map((val) => val.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);

  return Array.from(new Set(normalized));
}

function assertAccountStatusForGoogle(user) {
  if (!user.isActive) {
    throw new ApiError(403, "Account is inactive.");
  }

  if (user.role === "admin") {
    throw new ApiError(
      403,
      "Administrator accounts must sign in through the Admin Portal."
    );
  }

  if (["provider", "driver", "student"].includes(user.role)) {
    if (user.approvalStatus === "pending") {
      throw new ApiError(
        403,
        "Your registration is under review. Please wait for admin approval."
      );
    }
    if (user.approvalStatus === "rejected") {
      const reason = user.rejectionReason ? ` Reason: ${user.rejectionReason}` : "";
      throw new ApiError(
        403,
        `Your ${user.role} registration was rejected by administrator.${reason} You may resubmit documents.`
      );
    }
    if (user.approvalStatus === "suspended") {
      throw new ApiError(
        403,
        `Your ${user.role} account has been suspended. Please contact support.`
      );
    }
    if (user.approvalStatus !== "approved") {
      throw new ApiError(
        403,
        "Your registration is under review. Please wait for admin approval."
      );
    }
  }
}

/* Google Sign-In: server verifies Google's ID token */
const googleLogin = asyncHandler(async (req, res) => {
  const { credential } = req.body || {};

  if (typeof credential !== "string" || !credential.trim()) {
    throw new ApiError(400, "Google credential is required.");
  }

  const idToken = credential.trim();
  if (idToken.split(".").length !== 3) {
    throw new ApiError(401, "Invalid Google ID token format.");
  }

  const allowedAudiences = getAllowedGoogleAudiences();

  if (allowedAudiences.length === 0) {
    console.warn("Google Sign-In attempted without configured GOOGLE_CLIENT_ID.");
    throw new ApiError(500, "Google Sign-In is not configured on the server.");
  }

  let ticket;

  try {
    ticket = await googleClient.verifyIdToken({
      idToken,
      audience: allowedAudiences.length === 1 ? allowedAudiences[0] : allowedAudiences
    });
  } catch (err) {
    console.warn("Google ID token verification failed:", err?.message || "unknown error");
    throw new ApiError(401, "Google verification failed. Please try again.");
  }

  const profile = ticket?.getPayload?.();

  if (
    !profile ||
    !profile.sub ||
    !profile.email ||
    profile.email_verified !== true ||
    !GOOGLE_ISSUERS.has(profile.iss) ||
    !allowedAudiences.includes(profile.aud) ||
    !Number.isFinite(Number(profile.exp)) ||
    Number(profile.exp) * 1000 <= Date.now()
  ) {
    console.warn("Google ID token payload failed claim validation.");
    throw new ApiError(401, "A valid, verified Google account is required.");
  }

  const email = profile.email.trim().toLowerCase();
  const googleSub = String(profile.sub).trim();

  let user = await User.findOne({ googleId: googleSub }).select("+password +refreshTokenHash");
  let isNewUser = false;

  if (!user) {
    const emailUser = await User.findOne({ email }).select("+password +refreshTokenHash");
    if (emailUser) {
      if (emailUser.googleId && emailUser.googleId !== googleSub) {
        throw new ApiError(409, "This email is linked to another Google account.");
      }
      // Prevent insecure automatic linking of existing password/OTP accounts via unconsented email match
      throw new ApiError(
        409,
        "An account with this email already exists. Please sign in with your password or Mobile OTP."
      );
    }

    const rawName = String(profile.name || email.split("@")[0] || "Customer").trim();
    const safeName = (rawName.length >= 2 ? rawName : `${rawName} User`).slice(0, 100);
    const pictureUrl =
      typeof profile.picture === "string" && /^https:\/\//i.test(profile.picture)
        ? profile.picture.trim()
        : "";

    try {
      user = await User.create({
        name: safeName,
        email,
        googleId: googleSub,
        phone: "",
        phoneVerified: false,
        profileCompleted: false,
        role: "customer",
        approvalStatus: "approved",
        registrationStatus: "approved",
        location: "Bagalkot",
        ...(pictureUrl ? { profileImage: { url: pictureUrl, publicId: "" } } : {})
      });
      isNewUser = true;
    } catch (err) {
      if (err?.code === 11000) {
        user = await User.findOne({ googleId: googleSub }).select("+password +refreshTokenHash");
        if (!user) {
          throw new ApiError(
            409,
            "An account with this email already exists. Please sign in with your password or Mobile OTP."
          );
        }
      } else {
        throw err;
      }
    }
  }

  assertAccountStatusForGoogle(user);

  const session = await createSession(user);
  session.isNewUser = isNewUser;

  return res.status(200).json(
    new ApiResponse(
      200,
      session,
      isNewUser ? "Google registration successful." : "Google login successful."
    )
  );
});

/* Refresh the current JWT session */
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};

  if (!refreshToken) {
    throw new ApiError(400, "refreshToken is required.");
  }

  let payload;

  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token.");
  }

  if (payload.type !== "refresh") {
    throw new ApiError(401, "Invalid refresh token.");
  }

  const user = await User.findById(payload.sub).select("+refreshTokenHash");

  if (
    !user ||
    !user.isActive ||
    !user.refreshTokenHash ||
    user.refreshTokenHash !== hashToken(refreshToken)
  ) {
    throw new ApiError(401, "Refresh token has been revoked.");
  }

  const nextAccessToken = createAccessToken(user);
  const nextRefreshToken = createRefreshToken(user);

  user.refreshTokenHash = hashToken(nextRefreshToken);
  await user.save();

  return res.json(
    new ApiResponse(200, {
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken
    })
  );
});

/* Logout */
const logout = asyncHandler(async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  if (userId) {
    await User.findByIdAndUpdate(userId, {
      $unset: { refreshTokenHash: 1 }
    });
  } else if (req.body?.refreshToken) {
    try {
      const payload = jwt.verify(req.body.refreshToken, process.env.JWT_REFRESH_SECRET);
      if (payload?.sub) {
        await User.findByIdAndUpdate(payload.sub, {
          $unset: { refreshTokenHash: 1 }
        });
      }
    } catch {}
  }

  return res.json(new ApiResponse(200, null, "Logged out."));
});

/* Admin specific login: enforces strict admin role and creates audit log */
const adminLogin = asyncHandler(async (req, res) => {
  const { email, identifier, login: bodyLogin, password } = req.body;
  const loginId = String(identifier || email || bodyLogin || "").trim();

  if (!loginId || !password) {
    throw new ApiError(400, "Admin email and password are required.");
  }

  const user = await authenticateWithPassword(loginId, password, {
    mode: "admin",
    invalidMessage: "Invalid administrator credentials.",
    otpMessage: "Invalid administrator credentials."
  });

  if (user.role !== "admin") {
    throw new ApiError(403, "Access denied. Only system administrators can access this portal.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Administrator account is deactivated.");
  }

  await AuditLog.create({
    userId: user._id,
    adminName: user.name,
    adminEmail: user.email,
    action: "ADMIN_LOGIN",
    targetUserId: user._id,
    targetRole: "admin",
    details: "Administrator authenticated successfully.",
    ipAddress: req.ip || ""
  });

  const session = await createSession(user);
  return res.json(new ApiResponse(200, session, "Administrator login successful."));
});

module.exports = {
  register,
  login,
  adminLogin,
  googleLogin,
  refresh,
  logout
};
