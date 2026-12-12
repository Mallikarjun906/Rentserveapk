const ApiError = require("../utils/ApiError");

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  const isProd = process.env.NODE_ENV === "production";
  let status = err.statusCode || 500;
  let message = err.message || "Internal server error.";

  if (err.name === "ValidationError") {
    status = 400;
    message = isProd ? "Invalid request input." : err.message;
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid resource ID.";
  } else if (err.code === 11000) {
    status = 409;
    message = "A record with this value already exists.";
  } else if (err.name === "MulterError") {
    status = 400;
    message = err.message;
  } else if (status >= 500 && isProd) {
    message = "Internal server error.";
  }

  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    message,
    ...(!isProd && err.details ? { details: err.details } : {})
  });
}

module.exports = { notFound, errorHandler };
