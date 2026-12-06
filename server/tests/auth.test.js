import test from "node:test";
import assert from "node:assert/strict";
import { createAuthTokens, verifyAuthToken } from "../services/auth/tokens.js";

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
