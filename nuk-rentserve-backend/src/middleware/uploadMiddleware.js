const multer = require("multer");
const crypto = require("crypto");
const { cloudinary, cloudinaryConfigured } = require("../config/cloudinary");
const { assertValidFileSignature } = require("../utils/fileSignature");
const ApiError = require("../utils/ApiError");

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) return cb(new ApiError(400, "Only JPEG, PNG, and WebP images are allowed."));
    if (!cloudinaryConfigured) return cb(new ApiError(503, "Image uploads are not configured. Set Cloudinary environment variables."));
    cb(null, true);
  }
});

function uploadBufferToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "student-connect/listings",
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          public_id: `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            path: result.secure_url,
            secure_url: result.secure_url,
            filename: result.public_id,
            public_id: result.public_id
          });
        }
      )
      .end(buffer);
  });
}

function uploadListingImages(req, res, next) {
  upload.array("images", 10)(req, res, async (err) => {
    if (err) return next(err);
    if (!Array.isArray(req.files) || req.files.length === 0) return next();

    try {
      for (const file of req.files) {
        const sig = assertValidFileSignature(file.buffer, { allowPdf: false, fieldName: "images" });
        if (!sig.valid) {
          throw new ApiError(400, sig.reason);
        }
        file.mimetype = sig.mime;
        file.detectedExtension = sig.ext;
      }

      req.files = await Promise.all(
        req.files.map(async (file) => ({
          ...file,
          ...(await uploadBufferToCloudinary(file.buffer))
        }))
      );
      return next();
    } catch (uploadErr) {
      return next(uploadErr instanceof ApiError ? uploadErr : new ApiError(502, "Listing image upload failed."));
    }
  });
}

module.exports = { uploadListingImages };
