import test from "node:test";
import assert from "node:assert/strict";
import { createAuthTokens, verifyAuthToken } from "../services/auth/tokens.js";
import { authenticate } from "../middleware/authenticate.js";

test("auth JWTs carry user details and the access token expires after one day", () => {
  const previousAccessSecret = process.env.JWT_ACCESS_SECRET;
  const previousRefreshSecret = process.env.JWT_REFRESH_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-access-secret-that-is-long-enough-123";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-that-is-long-enough-456";

  try {
    const user = { id: "507f1f77bcf86cd799439011", email: "avery@example.com", role: "user" };
    const tokens = createAuthTokens(user);
    const access = verifyAuthToken(tokens.accessToken, "access");
    const refresh = verifyAuthToken(tokens.refreshToken, "refresh");

    assert.equal(access.sub, user.id);
    assert.equal(access.email, user.email);
    assert.equal(access.role, user.role);
    assert.equal(access.exp - access.iat, 24 * 60 * 60);
    assert.equal(refresh.exp - refresh.iat, 7 * 24 * 60 * 60);
  } finally {
    if (previousAccessSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previousAccessSecret;
    if (previousRefreshSecret === undefined) delete process.env.JWT_REFRESH_SECRET;
    else process.env.JWT_REFRESH_SECRET = previousRefreshSecret;
  }
});

test("registration OTP expires after three minutes and verifies against its hash", async () => {
  const { OTP_TTL_SECONDS, generateOtp, hashOtp, verifyOtp, otpExpiry } =
    await import("../services/auth/otp.js");
  const configured = Number(process.env.OTP_TTL_SECONDS);
  const expected =
    Number.isInteger(configured) && configured > 0 ? configured : 180;

  assert.equal(OTP_TTL_SECONDS, expected);
  const before = Date.now();
  const expiresAt = otpExpiry().getTime();
  assert.ok(expiresAt - before >= expected * 1000 - 1000);
  assert.ok(expiresAt - before <= expected * 1000 + 1000);

  const code = generateOtp();
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyOtp(code, hashOtp(code)), true);
});

test("auth middleware accepts Bearer access tokens and access cookies", () => {
  const previousAccessSecret = process.env.JWT_ACCESS_SECRET;
  const previousRefreshSecret = process.env.JWT_REFRESH_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-access-secret-that-is-long-enough-123";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-that-is-long-enough-456";

  try {
    const user = { id: "507f1f77bcf86cd799439011", email: "avery@example.com", role: "user" };
    const accessToken = createAuthTokens(user).accessToken;
    const requests = [
      { authorization: `Bearer ${accessToken}`, cookies: {} },
      { authorization: undefined, cookies: { accessToken } }
    ];

    for (const request of requests) {
      let nextCalled = false;
      const req = {
        cookies: request.cookies,
        get: (name) => (name === "authorization" ? request.authorization : undefined)
      };
      const res = {
        status() {
          return this;
        },
        json(body) {
          throw new Error(`Unexpected authentication error: ${body.error}`);
        }
      };

      authenticate(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true);
      assert.equal(req.auth.sub, user.id);
    }
  } finally {
    if (previousAccessSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previousAccessSecret;
    if (previousRefreshSecret === undefined) delete process.env.JWT_REFRESH_SECRET;
    else process.env.JWT_REFRESH_SECRET = previousRefreshSecret;
  }
});
