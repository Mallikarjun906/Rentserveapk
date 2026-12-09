const {
  normalizePhoneNumber,
  buildPhoneQuery,
  buildLoginIdentifierQuery,
} = require("../src/utils/phoneUtils");

describe("phoneUtils identifier and phone query builders", () => {
  test("normalizePhoneNumber extracts 10-digit Indian mobile and +91 E.164 format", () => {
    expect(normalizePhoneNumber("+91", "+91 98765 43210")).toEqual({
      phoneCountryCode: "+91",
      phoneNumber: "9876543210",
      normalizedPhoneNumber: "+919876543210",
    });
    expect(normalizePhoneNumber("+91", "09876543210").normalizedPhoneNumber).toBe("+919876543210");
  });

  test("buildPhoneQuery avoids matching emails or empty/short strings", () => {
    expect(buildPhoneQuery("")).toEqual({ _id: null });
    expect(buildPhoneQuery("user123@example.com")).toEqual({ _id: null });
    expect(buildPhoneQuery("123")).toEqual({ _id: null });
  });

  test("buildPhoneQuery generates candidates for 10-digit, +91, 91, 0-prefixed, and spaced formats", () => {
    const q = buildPhoneQuery("+91 98765 43210");
    expect(Array.isArray(q.$or)).toBe(true);
    const phoneIn = q.$or.find((c) => c.phone)?.phone.$in;
    expect(phoneIn).toEqual(
      expect.arrayContaining(["9876543210", "+919876543210", "919876543210", "09876543210", "+91 9876543210"])
    );
  });

  test("buildLoginIdentifierQuery lowers emails cleanly and expands phone formats", () => {
    expect(buildLoginIdentifierQuery("  Demo.Customer@NukRentServe.com ")).toEqual({
      $or: [{ email: "demo.customer@nukrentserve.com" }],
    });

    const phoneLogin = buildLoginIdentifierQuery("9876543210");
    expect(phoneLogin.$or.length).toBe(4);
    expect(phoneLogin.$or[0]).toEqual({ email: "9876543210" });
  });
});
