require("dotenv").config();
const mongoose = require("mongoose");

async function check() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required.");
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const User = mongoose.model("User", new mongoose.Schema({}, { strict: false }));
  const totalUsers = await User.countDocuments({});
  console.log("=== TOTAL USERS IN DB ===", totalUsers);

  const targetEmail = String(process.env.CHECK_USER_EMAIL || "").trim().toLowerCase();
  if (targetEmail) {
    const target = await User.findOne(
      { email: targetEmail },
      "name email phone role approvalStatus createdAt"
    ).lean();
    console.log("=== TARGET USER ===");
    console.log(target ? JSON.stringify(target, null, 2) : "NOT FOUND IN DATABASE");
  } else {
    console.log("Set CHECK_USER_EMAIL to inspect a specific account.");
  }

  const AuditLog = mongoose.model("AuditLog", new mongoose.Schema({}, { strict: false }));
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(10).lean();
  console.log("\n=== RECENT AUDIT LOGS ===");
  logs.forEach(l => console.log(l.createdAt, l.action));

  await mongoose.disconnect();
}

check().catch(console.error);
