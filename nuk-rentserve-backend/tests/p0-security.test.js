const crypto = require("crypto");
const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const app = require("../src/app");
const connectDB = require("../src/config/db");
const User = require("../src/models/User");
const PhoneOtp = require("../src/models/PhoneOtp");
const PhoneVerificationSession = require("../src/models/PhoneVerificationSession");
const Booking = require("../src/models/Booking");
const TransportBooking = require("../src/models/TransportBooking");
const TransportMessage = require("../src/models/TransportMessage");
const Conversation = require("../src/models/Conversation");
const ProviderApplication = require("../src/models/ProviderApplication");
const ServiceProvider = require("../src/models/ServiceProvider");
const ServiceListing = require("../src/models/ServiceListing");
const Property = require("../src/models/Property");
const AuditLog = require("../src/models/AuditLog");
const { assertValidFileSignature } = require("../src/utils/fileSignature");

const hashOtp = (otp) => crypto.createHash("sha256").update(String(otp)).digest("hex");
const makeId = () => new mongoose.Types.ObjectId().toString();

function makeQuery(resultOrFn) {
  const exec = async () => (typeof resultOrFn === "function" ? resultOrFn() : resultOrFn);
  const q = {
    select: () => q,
    sort: () => q,
    skip: () => q,
    limit: () => q,
    populate: () => q,
    lean: () => q,
    then: (res, rej) => exec().then(res, rej),
    catch: (rej) => exec().catch(rej),
  };
  return q;
}

describe("P0 Critical Production Security Suite", () => {
  const originalEnv = { ...process.env };
  const origReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");

  beforeAll(() => {
    Object.defineProperty(mongoose.connection, "readyState", {
      get: () => 1,
      configurable: true,
    });
  });

  afterAll(() => {
    if (origReadyStateDesc) {
      Object.defineProperty(mongoose.connection, "readyState", origReadyStateDesc);
    } else {
      delete mongoose.connection.readyState;
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = { ...originalEnv };
    Object.defineProperty(mongoose.connection, "readyState", {
      get: () => 1,
      configurable: true,
    });
  });

  function setupMockStore() {
    const db = {
      users: [],
      otps: [],
      sessions: [],
      bookings: [],
      transportBookings: [],
      messages: [],
      conversations: [],
      applications: [],
      serviceProviders: [],
      serviceListings: [],
      properties: [],
      auditLogs: [],
    };

    const wrapDoc = (collection, raw) => {
      const doc = { ...raw };
      doc.id = String(doc._id);
      doc.toObject = () => ({ ...doc });
      doc.save = async () => {
        const idx = collection.findIndex((x) => String(x._id) === String(doc._id));
        if (idx >= 0) collection[idx] = { ...doc };
        else collection.push({ ...doc });
        return doc;
      };
      return doc;
    };

    const matchCond = (item, filter = {}) => {
      if (!filter || Object.keys(filter).length === 0) return true;
      for (const [k, v] of Object.entries(filter)) {
        if (k === "$or") {
          if (!v.some((sub) => matchCond(item, sub))) return false;
        } else if (k === "$and") {
          if (!v.every((sub) => matchCond(item, sub))) return false;
        } else if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof mongoose.Types.ObjectId)) {
          const val = item[k];
          if ("$in" in v && !v.$in.map(String).includes(String(val))) return false;
          if ("$ne" in v && String(val) === String(v.$ne)) return false;
          if ("$gt" in v && !(new Date(val) > new Date(v.$gt))) return false;
          if ("$lt" in v && !(Number(val) < Number(v.$lt))) return false;
          if ("$lte" in v && !(new Date(val) <= new Date(v.$lte))) return false;
        } else {
          if (Array.isArray(item[k])) {
            if (!item[k].map(String).includes(String(v))) return false;
          } else if (String(item[k]) !== String(v)) {
            return false;
          }
        }
      }
      return true;
    };

    const applyUpdate = (item, update = {}) => {
      if (update.$set) {
        Object.assign(item, update.$set);
      }
      if (update.$inc) {
        for (const [k, delta] of Object.entries(update.$inc)) {
          item[k] = Number(item[k] || 0) + Number(delta);
        }
      }
      if (update.$addToSet) {
        for (const [k, val] of Object.entries(update.$addToSet)) {
          if (!Array.isArray(item[k])) item[k] = [];
          if (!item[k].map(String).includes(String(val))) item[k].push(val);
        }
      }
      for (const [k, v] of Object.entries(update)) {
        if (!k.startsWith("$")) item[k] = v;
      }
    };

    jest.spyOn(User, "findById").mockImplementation((id) => {
      const found = db.users.find((u) => String(u._id) === String(id));
      return makeQuery(found ? wrapDoc(db.users, found) : null);
    });
    jest.spyOn(User, "findOne").mockImplementation((filter) => {
      const found = db.users.find((u) => matchCond(u, filter));
      return makeQuery(found ? wrapDoc(db.users, found) : null);
    });
    jest.spyOn(User, "find").mockImplementation((filter) =>
      makeQuery(db.users.filter((u) => matchCond(u, filter)).map((u) => wrapDoc(db.users, u)))
    );
    jest.spyOn(User, "findByIdAndUpdate").mockImplementation((id, update) => {
      const found = db.users.find((u) => String(u._id) === String(id));
      if (!found) return makeQuery(null);
      applyUpdate(found, update);
      return makeQuery(wrapDoc(db.users, found));
    });
    jest.spyOn(User, "countDocuments").mockImplementation(async (filter) =>
      db.users.filter((u) => matchCond(u, filter)).length
    );
    jest.spyOn(User, "updateOne").mockImplementation(async (filter, update) => {
      const found = db.users.find((u) => matchCond(u, filter));
      if (found) applyUpdate(found, update);
      return { modifiedCount: found ? 1 : 0 };
    });

    jest.spyOn(PhoneOtp, "create").mockImplementation(async (doc) => {
      const created = { ...doc, _id: makeId(), createdAt: new Date() };
      db.otps.push(created);
      return wrapDoc(db.otps, created);
    });
    jest.spyOn(PhoneOtp, "findOne").mockImplementation((filter) => {
      const found = [...db.otps].reverse().find((o) => matchCond(o, filter));
      return makeQuery(found ? wrapDoc(db.otps, found) : null);
    });
    jest.spyOn(PhoneOtp, "findOneAndUpdate").mockImplementation((filter, update) => {
      const found = db.otps.find((o) => matchCond(o, filter));
      if (!found) return makeQuery(null);
      applyUpdate(found, update);
      return makeQuery(wrapDoc(db.otps, found));
    });
    jest.spyOn(PhoneOtp, "deleteOne").mockImplementation(async (filter) => {
      const idx = db.otps.findIndex((o) => matchCond(o, filter));
      if (idx >= 0) db.otps.splice(idx, 1);
      return { deletedCount: idx >= 0 ? 1 : 0 };
    });
    jest.spyOn(PhoneOtp, "deleteMany").mockImplementation(async (filter) => {
      db.otps = db.otps.filter((o) => !matchCond(o, filter));
      return { deletedCount: 1 };
    });

    jest.spyOn(PhoneVerificationSession, "create").mockImplementation(async (doc) => {
      const created = { ...doc, _id: makeId(), createdAt: new Date() };
      db.sessions.push(created);
      return wrapDoc(db.sessions, created);
    });
    jest.spyOn(PhoneVerificationSession, "findOne").mockImplementation((filter) => {
      const found = db.sessions.find((s) => matchCond(s, filter));
      return makeQuery(found ? wrapDoc(db.sessions, found) : null);
    });
    jest.spyOn(PhoneVerificationSession, "findOneAndUpdate").mockImplementation((filter, update) => {
      const found = db.sessions.find((s) => matchCond(s, filter));
      if (!found) return makeQuery(null);
      applyUpdate(found, update);
      return makeQuery(wrapDoc(db.sessions, found));
    });

    jest.spyOn(Booking, "findById").mockImplementation((id) => {
      const found = db.bookings.find((b) => String(b._id) === String(id));
      if (!found) return makeQuery(null);
      const hydrated = {
        ...found,
        customerId: found.customerId ? { _id: found.customerId, toString: () => String(found.customerId) } : null,
        providerId: found.providerId ? { _id: found.providerId, toString: () => String(found.providerId) } : null,
        ownerId: found.ownerId ? { _id: found.ownerId, toString: () => String(found.ownerId) } : null,
      };
      return makeQuery(wrapDoc(db.bookings, hydrated));
    });
    jest.spyOn(Booking, "findOneAndUpdate").mockImplementation((filter, update) => {
      const found = db.bookings.find((b) => matchCond(b, filter));
      if (!found) return makeQuery(null);
      applyUpdate(found, update);
      return makeQuery(wrapDoc(db.bookings, found));
    });

    jest.spyOn(TransportBooking, "findById").mockImplementation((id) => {
      const found = db.transportBookings.find((b) => String(b._id) === String(id));
      return makeQuery(found ? wrapDoc(db.transportBookings, found) : null);
    });
    jest.spyOn(TransportBooking, "findOneAndUpdate").mockImplementation((filter, update) => {
      const found = db.transportBookings.find((b) => matchCond(b, filter));
      if (!found) return makeQuery(null);
      applyUpdate(found, update);
      return makeQuery(wrapDoc(db.transportBookings, found));
    });

    jest.spyOn(Conversation, "findById").mockImplementation((id) => {
      const found = db.conversations.find((c) => String(c._id) === String(id));
      return makeQuery(found ? wrapDoc(db.conversations, found) : null);
    });

    jest.spyOn(TransportMessage, "updateMany").mockResolvedValue({ modifiedCount: 0 });
    jest.spyOn(TransportMessage, "find").mockImplementation(() => makeQuery([]));

    jest.spyOn(ProviderApplication, "findById").mockImplementation((id) => {
      const found = db.applications.find((a) => String(a._id) === String(id));
      return makeQuery(found ? wrapDoc(db.applications, found) : null);
    });
    jest.spyOn(ProviderApplication, "findOne").mockImplementation((filter) => {
      const found = db.applications.find((a) => matchCond(a, filter));
      return makeQuery(found ? wrapDoc(db.applications, found) : null);
    });
    jest.spyOn(ProviderApplication, "find").mockImplementation((filter) =>
      makeQuery(db.applications.filter((a) => matchCond(a, filter)))
    );
    jest.spyOn(ProviderApplication, "updateMany").mockImplementation(async (filter, update) => {
      let modifiedCount = 0;
      for (const item of db.applications) {
        if (matchCond(item, filter)) {
          applyUpdate(item, update);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });

    jest.spyOn(ServiceProvider, "findOne").mockImplementation((filter) => {
      const found = db.serviceProviders.find((sp) => matchCond(sp, filter));
      return makeQuery(found ? wrapDoc(db.serviceProviders, found) : null);
    });
    jest.spyOn(ServiceProvider, "updateMany").mockImplementation(async (filter, update) => {
      let modifiedCount = 0;
      for (const item of db.serviceProviders) {
        if (matchCond(item, filter)) {
          applyUpdate(item, update);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });

    jest.spyOn(ServiceListing, "updateMany").mockImplementation(async (filter, update) => {
      let modifiedCount = 0;
      for (const item of db.serviceListings) {
        if (matchCond(item, filter)) {
          applyUpdate(item, update);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });

    jest.spyOn(Property, "updateMany").mockImplementation(async (filter, update) => {
      let modifiedCount = 0;
      for (const item of db.properties) {
        if (matchCond(item, filter)) {
          applyUpdate(item, update);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });

    jest.spyOn(AuditLog, "create").mockImplementation(async (docs) => {
      const list = Array.isArray(docs) ? docs : [docs];
      for (const d of list) {
        if (typeof d.details !== "string") {
          throw new Error("AuditLog.details must be a String");
        }
        db.auditLogs.push({ ...d, _id: makeId(), createdAt: new Date() });
      }
      return Array.isArray(docs) ? list : list[0];
    });

    jest.spyOn(mongoose, "startSession").mockImplementation(async () => ({
      withTransaction: async (fn) => fn(),
      endSession: async () => {},
    }));

    return db;
  }

  function signAccess(user) {
    return jwt.sign({ sub: String(user._id), role: user.role }, process.env.JWT_ACCESS_SECRET, {
      expiresIn: "15m",
    });
  }

  test("1. OTP expiration, attempt limit (5), replay, and cross-purpose prevention", async () => {
    const db = setupMockStore();
    const customer = {
      _id: makeId(),
      name: "Test Customer",
      email: "cust@example.com",
      phone: "9876543210",
      phoneNumber: "9876543210",
      normalizedPhoneNumber: "+919876543210",
      role: "customer",
      approvalStatus: "approved",
      isActive: true,
    };
    db.users.push(customer);

    // 1A. Expired OTP rejected
    db.otps.push({
      _id: makeId(),
      phone: "9876543210",
      normalizedPhoneNumber: "+919876543210",
      purpose: "customer-login",
      otpHash: hashOtp("111111"),
      attempts: 0,
      maxAttempts: 5,
      verified: false,
      expiresAt: new Date(Date.now() - 60000),
    });
    const expiredRes = await request(app)
      .post("/api/v1/auth/phone/verify-otp")
      .send({ phone: "9876543210", otp: "111111", purpose: "customer-login" });
    expect(expiredRes.status).toBe(400);

    // 1B. Cross-purpose OTP rejected in Mode C login-with-otp
    db.otps = [
      {
        _id: makeId(),
        phone: "9876543210",
        normalizedPhoneNumber: "+919876543210",
        purpose: "password-reset",
        otpHash: hashOtp("222222"),
        attempts: 0,
        maxAttempts: 5,
        verified: false,
        expiresAt: new Date(Date.now() + 300000),
      },
    ];
    const crossPurposeRes = await request(app)
      .post("/api/v1/auth/phone/login-with-otp")
      .send({ phone: "9876543210", otp: "222222", role: "customer" });
    expect(crossPurposeRes.status).toBe(400);

    // 1C. Max attempts enforced in Mode C login-with-otp and deletes/blocks on 5th failed attempt
    db.otps = [
      {
        _id: makeId(),
        phone: "9876543210",
        normalizedPhoneNumber: "+919876543210",
        purpose: "customer-login",
        otpHash: hashOtp("654321"),
        attempts: 0,
        maxAttempts: 5,
        verified: false,
        expiresAt: new Date(Date.now() + 300000),
      },
    ];
    for (let i = 0; i < 5; i += 1) {
      const badTry = await request(app)
        .post("/api/v1/auth/phone/login-with-otp")
        .send({ phone: "9876543210", otp: "000000", role: "customer" });
      expect(badTry.status).toBe(400);
    }
    // Even the real OTP is now rejected because record exceeded maxAttempts and was removed
    const afterLockRes = await request(app)
      .post("/api/v1/auth/phone/login-with-otp")
      .send({ phone: "9876543210", otp: "654321", role: "customer" });
    expect(afterLockRes.status).toBe(400);

    // 1D. Single-use OTP replay prevention
    db.otps = [
      {
        _id: makeId(),
        phone: "9876543210",
        normalizedPhoneNumber: "+919876543210",
        purpose: "customer-login",
        otpHash: hashOtp("789012"),
        attempts: 0,
        maxAttempts: 5,
        verified: false,
        expiresAt: new Date(Date.now() + 300000),
      },
    ];
    const firstUse = await request(app)
      .post("/api/v1/auth/phone/login-with-otp")
      .send({ phone: "9876543210", otp: "789012", role: "customer" });
    expect(firstUse.status).toBe(200);
    expect(firstUse.body.data.accessToken).toBeTruthy();

    const replayUse = await request(app)
      .post("/api/v1/auth/phone/login-with-otp")
      .send({ phone: "9876543210", otp: "789012", role: "customer" });
    expect(replayUse.status).toBe(400);

    // 1E. Production suppresses SHOW_DEV_OTP and fails closed when no SMS provider configured
    process.env.NODE_ENV = "production";
    process.env.SHOW_DEV_OTP = "true";
    delete process.env.PHONE_EMAIL_API_KEY;
    delete process.env.FAST2SMS_API_KEY;
    delete process.env.TWILIO_ACCOUNT_SID;
    const prodOtpRes = await request(app)
      .post("/api/v1/auth/phone/send-otp")
      .send({ phone: "9876543210", purpose: "customer-login" });
    expect(prodOtpRes.status).toBe(503);
    expect(prodOtpRes.body.data?.devOtp).toBeUndefined();
  });

  test("2. Unauthorized API access & URL query token removal", async () => {
    const db = setupMockStore();
    const user = {
      _id: makeId(),
      name: "Alice",
      email: "alice@example.com",
      role: "customer",
      approvalStatus: "approved",
      isActive: true,
    };
    const pendingStudent = {
      _id: makeId(),
      name: "Bob Student",
      email: "student@example.com",
      role: "student",
      approvalStatus: "pending",
      isActive: true,
    };
    db.users.push(user, pendingStudent);

    const noAuth = await request(app).get("/api/v1/users/me");
    expect(noAuth.status).toBe(401);

    const token = signAccess(user);
    const queryTokenRes = await request(app).get(`/api/v1/users/me?token=${token}`);
    expect(queryTokenRes.status).toBe(401);

    const bearerRes = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`);
    expect(bearerRes.status).toBe(200);

    // Pending student cannot post property
    const pendingToken = signAccess(pendingStudent);
    const unapprovedPost = await request(app)
      .post("/api/v1/properties")
      .set("Authorization", `Bearer ${pendingToken}`)
      .send({ title: "Room", rent: 3000, type: "room", address: "MG Rd", location: "Bagalkot" });
    expect(unapprovedPost.status).toBe(403);
  });

  test("3. Cross-account IDOR / BOLA protection on chat, private documents, and phone mutation", async () => {
    const db = setupMockStore();
    const customer = { _id: makeId(), name: "Cust", role: "customer", isActive: true, approvalStatus: "approved" };
    const assignedProv = { _id: makeId(), name: "Prov1", role: "provider", isActive: true, approvalStatus: "approved" };
    const otherProv = { _id: makeId(), name: "Prov2", role: "provider", isActive: true, approvalStatus: "approved" };
    db.users.push(customer, assignedProv, otherProv);

    const bookingId = makeId();
    db.bookings.push({
      _id: bookingId,
      customerId: customer._id,
      providerId: assignedProv._id,
      eligibleProviders: [assignedProv._id, otherProv._id],
      status: "accepted",
      bookingType: "service",
    });

    // Other previously eligible provider cannot read messages once assigned
    const otherRes = await request(app)
      .get(`/api/v1/chat/${bookingId}/messages`)
      .set("Authorization", `Bearer ${signAccess(otherProv)}`);
    expect(otherRes.status).toBe(403);

    // Assigned provider can read messages
    const assignedRes = await request(app)
      .get(`/api/v1/chat/${bookingId}/messages`)
      .set("Authorization", `Bearer ${signAccess(assignedProv)}`);
    expect(assignedRes.status).toBe(200);

    // Cross-account private document read blocked
    const appId = makeId();
    db.applications.push({
      _id: appId,
      userId: assignedProv._id,
      aadhaarDocument: { publicId: "local-nonexistent.jpg" },
    });
    const docOther = await request(app)
      .get(`/api/v1/documents/${appId}/aadhaarDocument`)
      .set("Authorization", `Bearer ${signAccess(customer)}`);
    expect(docOther.status).toBe(403);

    // Direct phone mutation via updateMe blocked
    const phoneChange = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${signAccess(customer)}`)
      .send({ phone: "9000099999" });
    expect(phoneChange.status).toBe(400);
  });

  test("4. Booking authorization, driver reject scoping, and ReDoS escaping", async () => {
    const db = setupMockStore();
    const customer = { _id: makeId(), name: "Cust", role: "customer", isActive: true, approvalStatus: "approved" };
    const prov = { _id: makeId(), name: "Prov", role: "provider", isActive: true, approvalStatus: "approved" };
    const driverA = { _id: makeId(), name: "DrvA", role: "driver", isActive: true, approvalStatus: "approved" };
    const driverB = { _id: makeId(), name: "DrvB", role: "driver", isActive: true, approvalStatus: "approved" };
    db.users.push(customer, prov, driverA, driverB);

    const bId = makeId();
    db.bookings.push({
      _id: bId,
      customerId: customer._id,
      providerId: prov._id,
      eligibleProviders: [prov._id],
      rejectedBy: [],
      status: "pending",
      bookingType: "service",
    });

    // Customer CANNOT accept or complete their own booking
    const custAccept = await request(app)
      .patch(`/api/v1/bookings/${bId}/status`)
      .set("Authorization", `Bearer ${signAccess(customer)}`)
      .send({ status: "accepted" });
    expect(custAccept.status).toBe(403);

    // Provider accepts, starts, completes
    const provAccept = await request(app)
      .patch(`/api/v1/bookings/${bId}/status`)
      .set("Authorization", `Bearer ${signAccess(prov)}`)
      .send({ status: "accepted" });
    expect(provAccept.status).toBe(200);

    const custComplete = await request(app)
      .patch(`/api/v1/bookings/${bId}/status`)
      .set("Authorization", `Bearer ${signAccess(customer)}`)
      .send({ status: "completed" });
    expect(custComplete.status).toBe(403);

    // Driver B cannot reject pending ride dispatched specifically to Driver A
    const tId = makeId();
    db.applications.push({ _id: makeId(), userId: driverB._id, status: "approved", category: "Auto", vehicleType: "auto" });
    db.transportBookings.push({
      _id: tId,
      customerId: customer._id,
      vehicleType: "auto",
      status: "pending",
      activeProviderId: driverA._id,
      declinedBy: [],
      dispatchQueue: [],
    });
    const drvBReject = await request(app)
      .patch(`/api/v1/transport-bookings/${tId}/status`)
      .set("Authorization", `Bearer ${signAccess(driverB)}`)
      .send({ status: "rejected" });
    expect(drvBReject.status).toBe(409);

    // Malicious ReDoS regex query returns cleanly in < 500ms without backtracking hang
    const start = Date.now();
    const redosRes = await request(app)
      .get("/api/v1/transport-bookings/nearby-drivers")
      .set("Authorization", `Bearer ${signAccess(customer)}`)
      .query({ vehicleType: "((((a+)+)+)+)$" });
    expect(redosRes.status).toBe(200);
    expect(Date.now() - start).toBeLessThan(500);
  });

  test("5. Database outage handling, fail-closed connectDB in prod, and production error masking", async () => {
    Object.defineProperty(mongoose.connection, "readyState", {
      get: () => 0,
      configurable: true,
    });
    const healthDown = await request(app).get("/api/v1/health");
    expect(healthDown.status).toBe(503);
    expect(healthDown.body.database).toBe("disconnected");

    Object.defineProperty(mongoose.connection, "readyState", {
      get: () => 1,
      configurable: true,
    });
    const healthUp = await request(app).get("/api/v1/health");
    expect(healthUp.status).toBe(200);
    expect(healthUp.body.database).toBe("connected");

    // In production, connectDB must fail loudly instead of using MongoMemoryServer
    process.env.NODE_ENV = "production";
    jest.spyOn(mongoose, "connect").mockRejectedValueOnce(new Error("Atlas unreachable"));
    await expect(connectDB("mongodb://invalid.example.com:27017/test")).rejects.toThrow(
      "Failed to establish primary database connection"
    );

    // Production error handler hides internal details
    setupMockStore();
    jest.spyOn(User, "findById").mockImplementationOnce(() => ({
      select: () => Promise.reject(new Error("ECONNREFUSED 10.0.0.5:27017 secret topology")),
    }));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const cust = { _id: makeId(), role: "customer", isActive: true };
    const errRes = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${signAccess(cust)}`);
    consoleSpy.mockRestore();
    expect(errRes.status).toBe(500);
    expect(errRes.body.message).toBe("Internal server error.");
  });

  test("6. File upload magic-byte signature validation rejects spoofed files and accepts real assets", () => {
    const fakeExe = Buffer.from("MZ\x90\x00\x03\x00\x00\x00fake-executable-bytes");
    expect(assertValidFileSignature(fakeExe, { allowPdf: true, fieldName: "aadhaarDocument" }).valid).toBe(false);

    const htmlPayload = Buffer.from("<script>alert(1)</script>");
    expect(assertValidFileSignature(htmlPayload, { allowPdf: false, fieldName: "images" }).valid).toBe(false);

    const pdfInImageSlot = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj");
    expect(assertValidFileSignature(pdfInImageSlot, { allowPdf: false, fieldName: "profileImage" }).valid).toBe(false);
    expect(assertValidFileSignature(pdfInImageSlot, { allowPdf: true, fieldName: "aadhaarDocument" })).toMatchObject({
      valid: true,
      mime: "application/pdf",
      ext: ".pdf",
    });

    const realJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    expect(assertValidFileSignature(realJpeg, { allowPdf: false, fieldName: "images" })).toMatchObject({
      valid: true,
      mime: "image/jpeg",
      ext: ".jpg",
    });
  });

  test("7. Transactional account deletion anonymizes PII, closes listings, and writes valid AuditLog", async () => {
    const db = setupMockStore();
    const owner = {
      _id: makeId(),
      name: "Ramesh",
      email: "ramesh@example.com",
      phone: "9988776655",
      phoneNumber: "9988776655",
      role: "owner",
      isActive: true,
      isOnline: true,
      savedProperties: [makeId()],
    };
    const otherOwnerId = makeId();
    db.users.push(owner);
    db.applications.push({ _id: makeId(), userId: owner._id, status: "approved", fullName: "Ramesh", email: "ramesh@example.com", phone: "9988776655" });
    db.properties.push({ _id: makeId(), ownerId: owner._id, status: "published", availability: true });
    db.properties.push({ _id: makeId(), ownerId: otherOwnerId, status: "published", availability: true });
    db.serviceListings.push({ _id: makeId(), providerId: owner._id, status: "published", availability: true });

    const delRes = await request(app)
      .delete("/api/v1/users/me")
      .set("Authorization", `Bearer ${signAccess(owner)}`)
      .send({ reason: "No longer needed" });

    expect(delRes.status).toBe(200);
    expect(db.users[0].isActive).toBe(false);
    expect(db.users[0].phone).toBe("");
    expect(db.users[0].email).toMatch(/@anonymized\.local$/);
    expect(db.applications[0].status).toBe("rejected");
    expect(db.properties[0].status).toBe("closed");
    expect(db.properties[1].status).toBe("published"); // Unrelated user untouched
    expect(db.serviceListings[0].status).toBe("closed");
    expect(db.auditLogs).toHaveLength(1);
    expect(db.auditLogs[0].action).toBe("ACCOUNT_DELETED_BY_USER");
  });

  test("8. Admin authorization enforcement & portal separation", async () => {
    const db = setupMockStore();
    const passwordHash = await bcrypt.hash("StrongAdminPass#2026", 10);
    const customer = { _id: makeId(), name: "Cust", email: "c@x.com", role: "customer", isActive: true, approvalStatus: "approved" };
    const admin = { _id: makeId(), name: "Admin", email: "admin@nuk.in", role: "admin", password: passwordHash, isActive: true, approvalStatus: "approved" };
    db.users.push(customer, admin);

    const custAdminCall = await request(app)
      .get("/api/v1/admin/users")
      .set("Authorization", `Bearer ${signAccess(customer)}`);
    expect(custAdminCall.status).toBe(403);

    // Admin blocked from general /auth/login
    const adminGeneralLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "admin@nuk.in", password: "StrongAdminPass#2026" });
    expect(adminGeneralLogin.status).toBe(403);

    const adminPortalCall = await request(app)
      .get("/api/v1/admin/users")
      .set("Authorization", `Bearer ${signAccess(admin)}`);
    expect(adminPortalCall.status).toBe(200);
  });

  test("9. Customer and provider password login gating by approval status", async () => {
    const db = setupMockStore();
    const passHash = await bcrypt.hash("SecureUser@1234", 10);
    const customer = {
      _id: makeId(),
      name: "Cust",
      email: "cust@nuk.in",
      phone: "9111111111",
      password: passHash,
      role: "customer",
      approvalStatus: "approved",
      isActive: true,
    };
    const pendingProv = {
      _id: makeId(),
      name: "PendingProv",
      email: "pprov@nuk.in",
      phone: "9222222222",
      password: passHash,
      role: "provider",
      approvalStatus: "pending",
      isActive: true,
    };
    const approvedProv = {
      _id: makeId(),
      name: "AppProv",
      email: "aprov@nuk.in",
      phone: "9333333333",
      password: passHash,
      role: "provider",
      approvalStatus: "approved",
      isActive: true,
    };
    db.users.push(customer, pendingProv, approvedProv);

    const custLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "cust@nuk.in", password: "SecureUser@1234" });
    expect(custLogin.status).toBe(200);
    expect(custLogin.body.data.accessToken).toBeTruthy();

    const pendingLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "pprov@nuk.in", password: "SecureUser@1234" });
    expect(pendingLogin.status).toBe(403);

    const approvedLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "aprov@nuk.in", password: "SecureUser@1234" });
    expect(approvedLogin.status).toBe(200);
    expect(approvedLogin.body.data.user.role).toBe("provider");
  });

  test("10. Website/mobile CORS compatibility and NoSQL operator sanitization", async () => {
    const db = setupMockStore();
    const cust = {
      _id: makeId(),
      name: "Cust",
      email: "san@nuk.in",
      password: await bcrypt.hash("Pass@1234", 10),
      role: "customer",
      approvalStatus: "approved",
      isActive: true,
    };
    db.users.push(cust);

    // Web Workers Origin allowed; Android (no Origin) allowed
    const webRes = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://rentserveapk.ukrentserve.workers.dev");
    expect(webRes.status).toBe(200);
    expect(webRes.headers["access-control-allow-origin"]).toBe("https://rentserveapk.ukrentserve.workers.dev");

    const mobileRes = await request(app).get("/api/v1/health");
    expect(mobileRes.status).toBe(200);

    // NoSQL operator object injected into identifier cannot match via $ne
    const nosqlLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: { $ne: "" }, password: "Pass@1234" });
    expect(nosqlLogin.status).toBe(400);
  });
});
