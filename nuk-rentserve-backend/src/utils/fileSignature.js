/**
 * Inspects file magic bytes to verify the true file format and ignore spoofed extensions/MIME headers.
 */
function detectFileSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg", isPdf: false };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: ".png", isPdf: false };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: ".webp", isPdf: false };
  }

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { mime: "application/pdf", ext: ".pdf", isPdf: true };
  }

  return null;
}

function assertValidFileSignature(buffer, { allowPdf = false, fieldName = "file" } = {}) {
  const sig = detectFileSignature(buffer);
  if (!sig) {
    return { valid: false, reason: `Uploaded ${fieldName} has an unsupported or invalid file signature.` };
  }
  if (!allowPdf && sig.isPdf) {
    return { valid: false, reason: `Uploaded ${fieldName} must be a valid JPEG, PNG, or WebP image.` };
  }
  return { valid: true, ...sig };
}

module.exports = { detectFileSignature, assertValidFileSignature };
