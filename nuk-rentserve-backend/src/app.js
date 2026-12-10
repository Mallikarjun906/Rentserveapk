const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { corsOptions } = require("./config/cors");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Render proxy configuration.
// Verify that one trusted proxy hop matches your deployment topology.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(helmet());

const corsMiddleware = cors(corsOptions);
app.use(corsMiddleware);
app.options("*", corsMiddleware);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  })
);

// Health checks
app.get("/health", (req, res) =>
  res.json({ success: true, message: "NUK RentServe API is running." })
);
app.get("/api/health", (req, res) =>
  res.json({ success: true, message: "NUK RentServe API is running." })
);
app.get("/api/v1/health", (req, res) =>
  res.json({ success: true, message: "NUK RentServe API is running." })
);

// Authentication
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/v1/auth", require("./routes/authRoutes"));

// Users
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/v1/users", require("./routes/userRoutes"));

// Service providers
app.use("/api/providers", require("./routes/providerRoutes"));
app.use("/api/v1/providers", require("./routes/providerRoutes"));

// Categories
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/v1/categories", require("./routes/categoryRoutes"));

// Services
app.use("/api/services", require("./routes/serviceRoutes"));
app.use("/api/v1/services", require("./routes/serviceCompatRoutes"));
app.use("/api/v1/services", require("./routes/serviceRoutes"));

// Jobs
app.use("/api/jobs", require("./routes/jobRoutes"));
app.use("/api/v1/jobs", require("./routes/jobRoutes"));

// Applications
app.use("/api/applications", require("./routes/applicationRoutes"));
app.use("/api/v1/applications", require("./routes/applicationRoutes"));

// Properties
app.use("/api/properties", require("./routes/propertyRoutes"));
app.use("/api/v1/properties", require("./routes/propertyCompatRoutes"));
app.use("/api/v1/properties", require("./routes/propertyRoutes"));

// Enquiries
app.use("/api/enquiries", require("./routes/enquiryRoutes"));
app.use("/api/v1/enquiries", require("./routes/enquiryRoutes"));

// Transport bookings and provider support
app.use("/api/transport-bookings", require("./routes/transportBookingRoutes"));
app.use("/api/v1/transport-bookings", require("./routes/transportBookingRoutes"));
app.use("/api/support", require("./routes/supportRoutes"));
app.use("/api/v1/support", require("./routes/supportRoutes"));

// Reviews
app.use("/api/reviews", require("./routes/reviewRoutes"));
app.use("/api/v1/reviews", require("./routes/reviewRoutes"));

// Public dedicated admin login route with rate limiting
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many admin login attempts from this IP. Please try again after 15 minutes."
  }
});
app.post(["/api/admin/login", "/api/v1/admin/login"], adminLoginLimiter, require("./controllers/authController").adminLogin);

// Admin
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/v1/admin", require("./routes/adminRoutes"));

// Documents (resubmit and private viewing)
app.use("/api/documents", require("./routes/documentRoutes"));
app.use("/api/v1/documents", require("./routes/documentRoutes"));

// Bookings
app.use("/api/bookings", require("./routes/bookingRoutes"));
app.use("/api/v1/bookings", require("./routes/bookingRoutes"));

// Unified In-App Chat
app.use("/api/chat", require("./routes/chatRoutes"));
app.use("/api/v1/chat", require("./routes/chatRoutes"));

// Customer profile completion / update
const { authenticate: authenticateCustomer } = require("./middleware/authMiddleware");
const { uploadRegistrationFiles } = require("./middleware/identityUploadMiddleware");
const phoneAuthController = require("./controllers/phoneAuthController");
app.put(
  ["/api/customer/profile", "/api/v1/customer/profile"],
  authenticateCustomer,
  uploadRegistrationFiles,
  phoneAuthController.updateCustomerProfile
);

// Notifications
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/v1/notifications", require("./routes/notificationRoutes"));

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;