const request = require("supertest");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");

const User = require("../src/models/User");
const PhoneOtp = require("../src/models/PhoneOtp");
const PhoneVerificationSession = require("../src/models/PhoneVerificationSession");
const app = require("../src/app");

function makeJwtLike(payloadObj) {
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  return `${header}.${payload}.signature`;
}

function createInMemoryStores() {
  let idCounter = 1;
  const users = [];
  const otps = [];
  const sessions = [];

  const wrapUser = (raw) => {
    const doc = { ...raw };
    doc.id = doc._id;
    doc.save = async () => {
      const idx = users.findIndex((u) => u._id === doc._id);
      if (idx >= 0) users[idx] = { ...doc };
      return doc;
    };
    return doc;
  };

  const makeQuery = (result) => {
    const q = Promise.resolve(result);
    q.select = () => q;
    q.sort = () => q;
    q.lean = () => q;
    return q;
  };

  jest.spyOn(User, "findOne").mockImplementation((filter = {}) => {
    const match = users.find((u) => {
      if (filter.googleId && u.googleId !== filter.googleId) return false;
      if (filter.email && u.email !== filter.email) return false;
      if (filter._id?.$ne && u._id === filter._id.$ne) return false;
      if (filter.$or) {
        return filter.$or.some((cond) =>
          Object.entries(cond).every(([k, v]) => u[k] === v)
        );
      }
      return true;
    });
    return makeQuery(match ? wrapUser(match) : null);
  });

  jest.spyOn(User, "find").mockImplementation((filter = {}) => {
    const matches = users.filter((u) => {
      if (filter.email && u.email !== filter.email) return false;
      if (filter.$or) {
        return filter.$or.some((cond) =>
          Object.entries(cond).every(([k, v]) => u[k] === v)
        );
      }
      return true;
    });
    return makeQuery(matches.map(wrapUser));
  });

  jest.spyOn(User, "findById").mockImplementation((id) => {
    const match = users.find((u) => u._id === id || u.id === id);
    if (!match) return makeQuery(null);
    const wrapped = wrapUser(match);
    wrapped.toObject = () => ({ ...match });
    return makeQuery(wrapped);
  });

  jest.spyOn(User, "create").mockImplementation(async (data) => {
    if (users.some((u) => u.email === data.email)) {
      const err = new Error("Duplicate email");
      err.code = 11000;
      throw err;
    }
    const _id = `user_${idCounter++}`;
    const record = {
      _id,
      id: _id,
      isActive: true,
      approvalStatus: ["provider", "driver", "student"].includes(data.role)
        ? "pending"
        : "approved",
      registrationStatus: ["provider", "driver", "student"].includes(data.role)
        ? "pending"
        : "approved",
      phoneCountryCode: "+91",
      phoneVerified: false,
      profileCompleted: false,
      profileImage: { url: "", publicId: "" },
      ...data
    };
    users.push(record);
    return wrapUser(record);
  });

  jest.spyOn(User, "findByIdAndUpdate").mockImplementation((id, update) => {
    const idx = users.findIndex((u) => u._id === id || u.id === id);
    if (idx < 0) return makeQuery(null);
    if (update.$unset) {
      for (const k of Object.keys(update.$unset)) delete users[idx][k];
    } else {
      Object.assign(users[idx], update);
    }
    return makeQuery(wrapUser(users[idx]));
  });

  jest.spyOn(User, "updateOne").mockImplementation(async (filter, update) => {
    const idx = users.findIndex((u) =>
      Object.entries(filter).every(([k, v]) => u[k] === v)
    );
    if (idx >= 0 && update.$set) {
      Object.assign(users[idx], update.$set);
    }
    return { modifiedCount: idx >= 0 ? 1 : 0 };
  });

  jest.spyOn(User, "countDocuments").mockImplementation(async (filter = {}) => {
    return users.filter((u) =>
      Object.entries(filter).every(([k, v]) => u[k] === v)
    ).length;
  });

  jest.spyOn(PhoneOtp, "findOne").mockImplementation((filter = {}) => {
    const matches = otps.filter((o) =>
      Object.entries(filter).every(([k, v]) => {
        if (k === "expiresAt" && v?.$gt) return o.expiresAt > v.$gt;
        return o[k] === v;
      })
    );
    const last = matches.length ? matches[matches.length - 1] : null;
    if (!last) return makeQuery(null);
    last.save = async () => last;
    return makeQuery(last);
  });
  jest.spyOn(PhoneOtp, "deleteMany").mockImplementation(async () => ({ deletedCount: 0 }));
  jest.spyOn(PhoneOtp, "deleteOne").mockImplementation(async () => ({ deletedCount: 1 }));
  jest.spyOn(PhoneOtp, "findOneAndUpdate").mockImplementation(async (filter = {}, update = {}) => {
    const rec = otps.find(
      (o) =>
        (!filter._id || o._id === filter._id) &&
        (filter.verified === undefined || o.verified === filter.verified) &&
        (!filter.expiresAt?.$gt || o.expiresAt > filter.expiresAt.$gt) &&
        (!filter.attempts?.$lt || (o.attempts || 0) < filter.attempts.$lt)
    );
    if (!rec) return null;
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        rec[k] = (rec[k] || 0) + v;
      }
    }
    if (update.$set) {
      Object.assign(rec, update.$set);
    }
    return rec;
  });
  jest.spyOn(PhoneOtp, "create").mockImplementation(async (data) => {
    const rec = { _id: `otp_${idCounter++}`, ...data };
    otps.push(rec);
    return rec;
  });

  jest.spyOn(PhoneVerificationSession, "create").mockImplementation(async (data) => {
    const rec = { _id: `pvs_${idCounter++}`, used: false, ...data };
    sessions.push(rec);
    return rec;
  });
  jest.spyOn(PhoneVerificationSession, "findOne").mockImplementation((filter = {}) => {
    const rec = sessions.find(
      (s) =>
        (!filter.referenceHash || s.referenceHash === filter.referenceHash) &&
        (!filter.purpose || s.purpose === filter.purpose) &&
        (filter.used === undefined || s.used === filter.used)
    );
    if (!rec) return makeQuery(null);
    rec.save = async () => rec;
    return makeQuery(rec);
  });
  jest.spyOn(PhoneVerificationSession, "findOneAndUpdate").mockImplementation(async (filter, update) => {
    const rec = sessions.find(
      (s) =>
        s.referenceHash === filter.referenceHash &&
        (filter.purpose?.$in ? filter.purpose.$in.includes(s.purpose) : s.purpose === filter.purpose) &&
        s.used === filter.used &&
        (!filter.expiresAt?.$gt || s.expiresAt > filter.expiresAt.$gt)
    );
    if (!rec) return null;
    Object.assign(rec, update.$set);
    return rec;
  });

  return { users, otps, sessions };
}

describe("Google Sign-In Authentication & Security Suite", () => {
  const TEST_CLIENT_ID = "1234567890-testwebclient.apps.googleusercontent.com";
  const originalGoogleClientId = process.env.GOOGLE_CLIENT_ID;
  const originalViteGoogleClientId = process.env.VITE_GOOGLE_CLIENT_ID;
  let stores;

  beforeEach(() => {
    stores = createInMemoryStores();
    process.env.GOOGLE_CLIENT_ID = TEST_CLIENT_ID;
    delete process.env.VITE_GOOGLE_CLIENT_ID;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalGoogleClientId !== undefined) process.env.GOOGLE_CLIENT_ID = originalGoogleClientId;
    else delete process.env.GOOGLE_CLIENT_ID;
    if (originalViteGoogleClientId !== undefined) process.env.VITE_GOOGLE_CLIENT_ID = originalViteGoogleClientId;
    else delete process.env.VITE_GOOGLE_CLIENT_ID;
  });

  test("rejects missing credential (400) and malformed token (401)", async () => {
    const missing = await request(app).post("/api/v1/auth/google").send({});
    expect(missing.status).toBe(400);

    const malformed = await request(app)
      .post("/api/v1/auth/google")
      .send({ credential: "not-a-jwt" });
    expect(malformed.status).toBe(401);
  });

  test("returns 500 when no Google Client ID is configured on backend", async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_WEB_CLIENT_ID;
    delete process.env.GOOGLE_ANDROID_CLIENT_ID;
    delete process.env.GOOGLE_IOS_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

    const consoleSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const res = await request(app)
      .post("/api/v1/auth/google")
      .send({ credential: makeJwtLike({ sub: "g1" }) });

    expect(res.status).toBe(500);
    expect(res.body.message).toContain("not configured");
    consoleSpy.mockRestore();
  });

  test("rejects unverified email, invalid issuer, wrong audience, and expired token", async () => {
    const consoleSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeJwtLike({ sub: "g1" });

    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValueOnce({
      getPayload: () => ({
        sub: "google-sub-1",
        email: "user@gmail.com",
        email_verified: false,
        iss: "https://accounts.google.com",
        aud: TEST_CLIENT_ID,
        exp: futureExp
      })
    });
    expect((await request(app).post("/api/v1/auth/google").send({ credential: token })).status).toBe(401);

    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValueOnce({
      getPayload: () => ({
        sub: "google-sub-1",
        email: "user@gmail.com",
        email_verified: true,
        iss: "https://evil-issuer.example.com",
        aud: TEST_CLIENT_ID,
        exp: futureExp
      })
    });
    expect((await request(app).post("/api/v1/auth/google").send({ credential: token })).status).toBe(401);

    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValueOnce({
      getPayload: () => ({
        sub: "google-sub-1",
        email: "user@gmail.com",
        email_verified: true,
        iss: "https://accounts.google.com",
        aud: "other-client-id.apps.googleusercontent.com",
        exp: futureExp
      })
    });
    expect((await request(app).post("/api/v1/auth/google").send({ credential: token })).status).toBe(401);

    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValueOnce({
      getPayload: () => ({
        sub: "google-sub-1",
        email: "user@gmail.com",
        email_verified: true,
        iss: "https://accounts.google.com",
        aud: TEST_CLIENT_ID,
        exp: Math.floor(Date.now() / 1000) - 60
      })
    });
    expect((await request(app).post("/api/v1/auth/google").send({ credential: token })).status).toBe(401);

    consoleSpy.mockRestore();
  });

  test("registers new Google customer, persists session, refreshes token, and logs out cleanly", async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeJwtLike({ sub: "google-new-1" });

    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValue({
      getPayload: () => ({
        sub: "google-new-1",
        email: "NewGoogleUser@gmail.com",
        email_verified: true,
        name: "A",
        picture: "https://lh3.googleusercontent.com/a/photo",
        iss: "https://accounts.google.com",
        aud: TEST_CLIENT_ID,
        exp: futureExp
      })
    });

    const regRes = await request(app).post("/api/v1/auth/google").send({ credential: token });
    expect(regRes.status).toBe(200);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.isNewUser).toBe(true);
    expect(regRes.body.data.accessToken).toBeTruthy();
    expect(regRes.body.data.refreshToken).toBeTruthy();
    expect(regRes.body.data.user.email).toBe("newgoogleuser@gmail.com");
    expect(regRes.body.data.user.role).toBe("customer");
    expect(regRes.body.data.user.phoneVerified).toBe(false);
    expect(regRes.body.data.user.profileCompleted).toBe(false);

    const loginRes = await request(app).post("/api/v1/auth/google").send({ credential: token });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.isNewUser).toBe(false);
    expect(await User.countDocuments({ googleId: "google-new-1" })).toBe(1);

    const meRes = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${loginRes.body.data.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe("newgoogleuser@gmail.com");
    expect(meRes.body.data.phoneVerified).toBe(false);

    const refreshRes = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: loginRes.body.data.refreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    expect(refreshRes.body.data.refreshToken).toBeTruthy();

    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Authorization", `Bearer ${refreshRes.body.data.accessToken}`)
      .send({ refreshToken: refreshRes.body.data.refreshToken });
    expect(logoutRes.status).toBe(200);

    const revokedRefresh = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: refreshRes.body.data.refreshToken });
    expect(revokedRefresh.status).toBe(401);
  });

  test("prevents insecure automatic account linking and preserves password login", async () => {
    const hashedPassword = await bcrypt.hash("SecurePass@2026", 12);
    await User.create({
      name: "Existing Password User",
      email: "existing@gmail.com",
      phone: "9876543210",
      password: hashedPassword,
      role: "customer",
      approvalStatus: "approved",
      location: "Bagalkot"
    });

    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValueOnce({
      getPayload: () => ({
        sub: "google-sub-attacker",
        email: "existing@gmail.com",
        email_verified: true,
        name: "Existing",
        iss: "accounts.google.com",
        aud: TEST_CLIENT_ID,
        exp: futureExp
      })
    });

    const res = await request(app)
      .post("/api/v1/auth/google")
      .send({ credential: makeJwtLike({ sub: "google-sub-attacker" }) });

    expect(res.status).toBe(409);
    expect(stores.users[0].googleId).toBeUndefined();

    const pwRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "existing@gmail.com", password: "SecurePass@2026" });
    expect(pwRes.status).toBe(200);
    expect(pwRes.body.data.accessToken).toBeTruthy();
  });

  test("preserves admin approval gating for provider/driver/student and blocks admin portal bypass", async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeJwtLike({ sub: "google-prov" });

    await User.create({
      name: "Pending Provider",
      email: "pending.prov@gmail.com",
      phone: "9876543211",
      googleId: "google-prov",
      role: "provider",
      approvalStatus: "pending",
      location: "Bagalkot"
    });

    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValue({
      getPayload: () => ({
        sub: "google-prov",
        email: "pending.prov@gmail.com",
        email_verified: true,
        iss: "https://accounts.google.com",
        aud: TEST_CLIENT_ID,
        exp: futureExp
      })
    });

    const pendingRes = await request(app).post("/api/v1/auth/google").send({ credential: token });
    expect(pendingRes.status).toBe(403);
    expect(pendingRes.body.message).toContain("admin approval");

    await User.updateOne({ googleId: "google-prov" }, { $set: { approvalStatus: "approved" } });
    const approvedRes = await request(app).post("/api/v1/auth/google").send({ credential: token });
    expect(approvedRes.status).toBe(200);
    expect(approvedRes.body.data.user.role).toBe("provider");

    await User.updateOne({ googleId: "google-prov" }, { $set: { role: "admin" } });
    const adminRes = await request(app).post("/api/v1/auth/google").send({ credential: token });
    expect(adminRes.status).toBe(403);
  });

  test("preserves mobile OTP verification when Google customer completes profile", async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeJwtLike({ sub: "google-phone-flow" });

    jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValueOnce({
      getPayload: () => ({
        sub: "google-phone-flow",
        email: "phoneflow@gmail.com",
        email_verified: true,
        name: "Phone Flow User",
        iss: "https://accounts.google.com",
        aud: TEST_CLIENT_ID,
        exp: futureExp
      })
    });

    const regRes = await request(app).post("/api/v1/auth/google").send({ credential: token });
    expect(regRes.status).toBe(200);
    const accessToken = regRes.body.data.accessToken;

    const partialRes = await request(app)
      .put("/api/v1/customer/profile")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ name: "Updated Name", email: "phoneflow@gmail.com", city: "Hubballi" });
    expect(partialRes.status).toBe(200);
    expect(partialRes.body.data.phoneVerified).toBe(false);
    expect(partialRes.body.data.profileCompleted).toBe(false);

    process.env.SHOW_DEV_OTP = "true";
    const sendOtpRes = await request(app)
      .post("/api/v1/auth/phone/send-otp")
      .send({ phone: "9876543299", purpose: "profile-verification", role: "customer" });
    expect(sendOtpRes.status).toBe(200);

    const verifyOtpRes = await request(app)
      .post("/api/v1/auth/phone/verify-otp")
      .send({
        phone: "9876543299",
        otp: sendOtpRes.body.data.devOtp,
        purpose: "profile-verification"
      });
    expect(verifyOtpRes.status).toBe(200);

    const completeRes = await request(app)
      .put("/api/v1/customer/profile")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "Updated Name",
        email: "phoneflow@gmail.com",
        city: "Hubballi",
        verificationToken: verifyOtpRes.body.data.verificationToken
      });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.phoneVerified).toBe(true);
    expect(completeRes.body.data.profileCompleted).toBe(true);
    expect(completeRes.body.data.phone).toBe("9876543299");
  });
});
