function sanitizeValue(value) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = sanitizeValue(value[i]);
    }
    return value;
  }

  if (value && typeof value === "object") {
    if (value instanceof Date || Buffer.isBuffer(value)) {
      return value;
    }

    for (const key of Object.keys(value)) {
      if (
        key.startsWith("$") ||
        key.includes(".") ||
        key === "__proto__" ||
        key === "constructor" ||
        key === "prototype"
      ) {
        delete value[key];
      } else {
        value[key] = sanitizeValue(value[key]);
      }
    }
  }

  return value;
}

function sanitizeRequest(req, res, next) {
  if (req.body && typeof req.body === "object") {
    sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === "object") {
    sanitizeValue(req.params);
  }
  next();
}

module.exports = { sanitizeRequest, sanitizeValue };
