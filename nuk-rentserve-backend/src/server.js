require("dotenv").config();

const { validateEnv } = require("./config/env");
const connectDB = require("./config/db");

async function startServer() {
  validateEnv();
  await connectDB();

  // Initialize Default Service Categories
  const ServiceCategory = require("./models/ServiceCategory");
  const defaults = [
    ["Carpenter", "carpenter"],
    ["Plumber", "plumber"],
    ["Electrician", "electrician"],
    ["Painter", "painter"],
    ["Cleaning", "cleaning"],
    ["AC Repair", "ac-repair"],
    ["Appliance Repair", "appliance-repair"],
    ["Home Maintenance", "home-maintenance"],
    ["Other Services", "other-services"]
  ];
  for (const [name, slug] of defaults) {
    await ServiceCategory.updateOne(
      { name },
      { $setOnInsert: { name, slug, description: "Local service" } },
      { upsert: true }
    );
  }

  // Provision First Admin Account only when explicitly configured via environment variables
  const User = require("./models/User");
  const bcrypt = require("bcryptjs");
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = String(process.env.ADMIN_PASSWORD || "").trim();
  if (adminEmail) {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      if (!adminPassword || adminPassword.length < 12) {
        console.warn("[STARTUP] Skipping automatic admin creation: ADMIN_PASSWORD must be at least 12 characters.");
      } else {
        await User.create({
          name: process.env.ADMIN_NAME || "System Administrator",
          email: adminEmail,
          phone: process.env.ADMIN_PHONE || "9999999999",
          password: await bcrypt.hash(adminPassword, 12),
          role: "admin",
          approvalStatus: "approved",
          location: "Bagalkot"
        });
        console.log(`Administrator account provisioned: ${adminEmail}`);
      }
    }
  }

  const http = require("http");
  const app = require("./app");
  const { initSocket } = require("./services/socketService");
  const { attachSocketRedisAdapter } = require("./config/redis");
  const port = Number(process.env.PORT) || 5000;

  const server = http.createServer(app);
  server.requestTimeout = 30000;
  server.headersTimeout = 35000;
  server.keepAliveTimeout = 65000;

  const io = initSocket(server);
  await attachSocketRedisAdapter(io);

  server.listen(port, () => {
    console.log(`NUK RentServe Backend listening on http://localhost:${port}`);
    console.log(`Socket.IO initialized on port ${port}`);
    console.log(`Health check: http://localhost:${port}/api/v1/health`);
  });

  let isShuttingDown = false;
  const shutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[SERVER] Received ${signal}. Closing server gracefully...`);
    const forceTimer = setTimeout(() => {
      console.error("[SERVER] Forced exit after graceful shutdown timeout.");
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    server.close(async () => {
      try {
        const mongoose = require("mongoose");
        await mongoose.disconnect();
      } catch (err) {
        console.error("[SERVER] Error disconnecting MongoDB:", err.message);
      } finally {
        clearTimeout(forceTimer);
        process.exit(0);
      }
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error) => {
  console.error("Failed to start server:");
  console.error(error.stack || error);
  process.exit(1);
});
