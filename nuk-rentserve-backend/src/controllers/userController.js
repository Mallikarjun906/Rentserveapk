const mongoose = require("mongoose");
const User = require("../models/User");
const Property = require("../models/Property");
const ServiceListing = require("../models/ServiceListing");
const ServiceProvider = require("../models/ServiceProvider");
const ProviderApplication = require("../models/ProviderApplication");
const AuditLog = require("../models/AuditLog");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { uploadPublicImage } = require("../services/documentService");

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select(
    "name email phone phoneNumber phoneCountryCode phoneVerified phoneVerifiedAt profileCompleted role location approvalStatus registrationStatus rejectionReason isOnline isActive isDemo profileImage createdAt"
  );
  if (!user) throw new ApiError(404, "User not found.");

  const userObj = user.toObject();

  // If user does not have a direct profile image, check provider or application profile image
  if (!userObj.profileImage?.url) {
    const sp = await ServiceProvider.findOne({ userId: req.user.id }).select("profileImage");
    if (sp?.profileImage?.url) {
      userObj.profileImage = sp.profileImage;
    } else {
      const app = await ProviderApplication.findOne({ userId: req.user.id }).select("profileImage");
      if (app?.profileImage?.url) {
        userObj.profileImage = app.profileImage;
      }
    }
  }

  res.json(new ApiResponse(200, userObj));
});

const updateMe = asyncHandler(async (req, res) => {
  if (req.body.phone !== undefined) {
    throw new ApiError(
      400,
      "Direct phone number changes are not allowed. Complete OTP verification via profile verification first."
    );
  }

  const allowed = ["name", "location", "isOnline"];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  // Handle uploaded profile image file if present
  const profileFile = req.files?.profileImage?.[0] || req.file;
  if (profileFile) {
    const uploaded = await uploadPublicImage(profileFile);
    updates.profileImage = { url: uploaded.url, publicId: uploaded.publicId };
  } else if (req.body.profileImageUrl) {
    const cleanUrl = String(req.body.profileImageUrl).trim();
    if (!/^https:\/\/.+/i.test(cleanUrl)) {
      throw new ApiError(400, "Profile image URL must use https://.");
    }
    updates.profileImage = { url: cleanUrl, publicId: "" };
  }

  if (!Object.keys(updates).length) {
    throw new ApiError(400, "Provide name, location, isOnline, or profileImage to update.");
  }

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true }).select(
    "name email phone role location approvalStatus rejectionReason isOnline isActive isDemo profileImage createdAt"
  );

  if (updates.profileImage) {
    await ServiceProvider.updateMany({ userId: req.user.id }, { $set: { profileImage: updates.profileImage } });
    await ProviderApplication.updateMany({ userId: req.user.id }, { $set: { profileImage: updates.profileImage } });
  }

  if (updates.isOnline !== undefined) {
    await ProviderApplication.updateMany({ userId: req.user.id }, { $set: { isOnline: updates.isOnline } });
  }

  res.json(new ApiResponse(200, user, "Profile updated."));
});

const updateProfilePhoto = asyncHandler(async (req, res) => {
  const profileFile = req.files?.profileImage?.[0] || req.file;
  if (!profileFile) {
    throw new ApiError(400, "Please select an image file to upload.");
  }

  const uploaded = await uploadPublicImage(profileFile);
  const profileImage = { url: uploaded.url, publicId: uploaded.publicId };

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { profileImage },
    { new: true }
  ).select("name email phone role location approvalStatus rejectionReason isOnline isActive isDemo profileImage createdAt");

  await ServiceProvider.updateMany({ userId: req.user.id }, { $set: { profileImage } });
  await ProviderApplication.updateMany({ userId: req.user.id }, { $set: { profileImage } });

  res.json(new ApiResponse(200, { user, profileImage }, "Profile photo updated successfully."));
});

const deleteAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found.");

  const originalRole = user.role;
  const originalEmail = user.email;
  const reasonText = String(req.body?.reason || "User requested self-deletion").trim().slice(0, 500);
  const anonymizedEmail = `deleted_${user._id}_${Date.now()}@anonymized.local`;

  const applyAccountDeletion = async (session = null) => {
    const opts = session ? { session } : {};

    user.name = "Deleted User";
    user.email = anonymizedEmail;
    user.phone = "";
    user.phoneNumber = "";
    user.normalizedPhoneNumber = undefined;
    user.phoneVerified = false;
    user.password = undefined;
    user.googleId = undefined;
    user.authProvider = "local";
    user.profileImage = { url: "", publicId: "" };
    user.isActive = false;
    user.isOnline = false;
    user.refreshTokenHash = undefined;
    user.savedProperties = [];
    await user.save(opts);

    await ProviderApplication.updateMany(
      { userId: user._id },
      {
        $set: {
          status: "rejected",
          isOnline: false,
          fullName: "Deleted User",
          email: anonymizedEmail,
          phone: "",
          rejectionReason: "Account deleted by user request."
        }
      },
      opts
    );

    await ServiceProvider.updateMany(
      { userId: user._id },
      { $set: { availability: false, name: "Deleted Provider", phone: "" } },
      opts
    );

    await ServiceListing.updateMany(
      { providerId: user._id },
      { $set: { status: "closed", availability: false } },
      opts
    );

    await Property.updateMany(
      { ownerId: user._id },
      { $set: { status: "closed", availability: false, studentContact: "" } },
      opts
    );

    await AuditLog.create(
      [
        {
          userId: user._id,
          targetUserId: user._id,
          targetUserEmail: originalEmail || "",
          targetRole: originalRole || "",
          action: "ACCOUNT_DELETED_BY_USER",
          details: reasonText,
          reason: reasonText,
          metadata: { selfService: true },
          ipAddress: req.ip || ""
        }
      ],
      opts
    );
  };

  let session = null;
  try {
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      await applyAccountDeletion(session);
    });
  } catch (err) {
    const msg = String(err?.message || "");
    const nonReplicaSet =
      msg.includes("Transaction numbers are only allowed on a replica set") ||
      msg.includes("startSession") ||
      msg.includes("sessions are not supported");
    if (!nonReplicaSet) {
      throw err;
    }
    await applyAccountDeletion(null);
  } finally {
    if (session) {
      await session.endSession().catch(() => {});
    }
  }

  res.json(new ApiResponse(200, null, "Your account and personal data have been successfully deleted."));
});

const listFavourites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate({
      path: "savedProperties",
      populate: { path: "ownerId", select: "name phone location" },
    })
    .select("savedProperties");
  if (!user) throw new ApiError(404, "User not found.");

  const items = (user.savedProperties || [])
    .filter((p) => p && p.status === "published")
    .map((p) => ({
      ...p.toObject(),
      id: p._id.toString(),
      city: p.location,
      locality: p.address,
      available: Boolean(p.availability),
    }));

  res.json(new ApiResponse(200, items));
});

const toggleFavourite = asyncHandler(async (req, res) => {
  const propertyId = req.params.propertyId || req.body?.propertyId;
  if (!propertyId || !mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, "Valid propertyId is required.");
  }

  const property = await Property.findById(propertyId).select("_id status");
  if (!property || property.status !== "published") {
    throw new ApiError(404, "Property not found.");
  }

  const user = await User.findById(req.user.id).select("savedProperties");
  if (!user) throw new ApiError(404, "User not found.");

  const idx = (user.savedProperties || []).findIndex((id) => id.toString() === propertyId);
  let saved = false;
  if (idx >= 0) {
    user.savedProperties.splice(idx, 1);
    saved = false;
  } else {
    user.savedProperties.push(property._id);
    saved = true;
  }
  await user.save();

  res.json(
    new ApiResponse(
      200,
      {
        saved,
        propertyId,
        savedPropertyIds: user.savedProperties.map((id) => id.toString()),
      },
      saved ? "Added to saved properties." : "Removed from saved properties."
    )
  );
});

const removeFavourite = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;
  if (!propertyId || !mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, "Valid propertyId is required.");
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $pull: { savedProperties: propertyId } },
    { new: true }
  ).select("savedProperties");

  res.json(
    new ApiResponse(
      200,
      {
        saved: false,
        propertyId,
        savedPropertyIds: (user?.savedProperties || []).map((id) => id.toString()),
      },
      "Removed from saved properties."
    )
  );
});

module.exports = {
  getMe,
  updateMe,
  updateProfilePhoto,
  deleteAccount,
  listFavourites,
  toggleFavourite,
  removeFavourite,
};
