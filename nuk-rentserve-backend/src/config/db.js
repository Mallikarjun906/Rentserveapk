const mongoose = require("mongoose");

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("error", (err) => {
    console.error("[DB] MongoDB connection error:", err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[DB] MongoDB disconnected.");
  });

  mongoose.connection.on("reconnected", () => {
    console.log("[DB] MongoDB reconnected.");
  });
}

async function connectDB(uri = process.env.MONGODB_URI) {
  mongoose.set("strictQuery", true);
  attachConnectionListeners();

  try {
    if (!uri || !String(uri).trim()) {
      throw new Error("MONGODB_URI is not configured.");
    }

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: Number(process.env.DB_MAX_POOL_SIZE) || 25,
      minPoolSize: Number(process.env.DB_MIN_POOL_SIZE) || 2
    });

    const databaseName = mongoose.connection.name || "configured database";
    console.log(`MongoDB connected to database: ${databaseName}`);
  } catch (err) {
    // NEVER fall back to an ephemeral in-memory database in production or staging
    const allowMemoryFallback =
      process.env.NODE_ENV !== "production" &&
      process.env.ALLOW_MEMORY_DB_FALLBACK === "true";

    if (!allowMemoryFallback) {
      throw new Error(`Failed to establish primary database connection: ${err.message}`);
    }

    console.warn(
      `Primary MongoDB URI unreachable (${err.message}). Starting explicit local memory DB fallback (ALLOW_MEMORY_DB_FALLBACK=true)...`
    );
    const { MongoMemoryServer } = require("mongodb-memory-server");
    const mongod = await MongoMemoryServer.create();
    const memoryUri = mongod.getUri();
    await mongoose.connect(memoryUri);
    console.log("Embedded MongoDB active for local development.");
  }
}

module.exports = connectDB;
