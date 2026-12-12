const multer = require("multer");
const ApiError = require("../utils/ApiError");
const { assertValidFileSignature } = require("../utils/fileSignature");

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/jpg"]);
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/jpg", "application/pdf"]);
const docFields = new Set([
  "aadhaarDocument",
  "govtIdDocument",
  "addressProofDocument",
  "drivingLicenceDocument",
  "vehicleRcDocument",
  "studentIdCardDocument",
  "studentIdCard",
  "file",
  "document"
]);
const photoFields = new Set(["profileImage", "photo", "avatar", "vehicleImages", "image", "attachment"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10, fields: 40, parts: 50 },
  fileFilter: (_req, file, cb) => {
    if (docFields.has(file.fieldname)) {
      if (!allowedTypes.has(file.mimetype)) {
        return cb(new ApiError(400, "Documents must be JPG, PNG, WebP, or PDF format (max 5 MB)."));
      }
    } else if (photoFields.has(file.fieldname)) {
      if (!imageTypes.has(file.mimetype)) {
        return cb(new ApiError(400, "Photos must be JPG, PNG, or WebP format (max 5 MB each)."));
      }
    } else {
      return cb(new ApiError(400, `Unexpected upload field: ${file.fieldname}`));
    }
    cb(null, true);
  }
});

function validateUploadedFileSignatures(req) {
  const allFiles = [];
  if (Array.isArray(req.files)) {
    allFiles.push(...req.files);
  } else if (req.files && typeof req.files === "object") {
    for (const fileList of Object.values(req.files)) {
      if (Array.isArray(fileList)) allFiles.push(...fileList);
    }
  }
  if (req.file) allFiles.push(req.file);

  for (const file of allFiles) {
    const allowPdf = docFields.has(file.fieldname);
    const sig = assertValidFileSignature(file.buffer, { allowPdf, fieldName: file.fieldname });
    if (!sig.valid) {
      throw new ApiError(400, sig.reason);
    }
    // Pin verified type & safe extension from magic bytes, never trusting client extension/MIME
    file.mimetype = sig.mime;
    file.detectedExtension = sig.ext;
  }
}

function uploadRegistrationFiles(req, res, next) {
  upload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "photo", maxCount: 1 },
    { name: "avatar", maxCount: 1 },
    { name: "image", maxCount: 1 },
    { name: "attachment", maxCount: 1 },
    { name: "aadhaarDocument", maxCount: 1 },
    { name: "govtIdDocument", maxCount: 1 },
    { name: "addressProofDocument", maxCount: 1 },
    { name: "drivingLicenceDocument", maxCount: 1 },
    { name: "vehicleRcDocument", maxCount: 1 },
    { name: "studentIdCardDocument", maxCount: 1 },
    { name: "studentIdCard", maxCount: 1 },
    { name: "vehicleImages", maxCount: 5 },
    { name: "document", maxCount: 1 },
    { name: "file", maxCount: 1 }
  ])(req, res, (err) => {
    if (err) return next(err);
    try {
      validateUploadedFileSignatures(req);
      return next();
    } catch (sigErr) {
      return next(sigErr);
    }
  });
}

module.exports = {
  uploadAadhaarDocument: uploadRegistrationFiles,
  uploadProviderApplicationFiles: uploadRegistrationFiles,
  uploadRegistrationFiles
};
