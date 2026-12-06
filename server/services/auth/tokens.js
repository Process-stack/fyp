import { createHash, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";

const ACCESS_TOKEN_TTL = "1d";
const REFRESH_TOKEN_TTL = "7d";

function getSecret(name) {
  const secret = process.env[name];
  if (!secret || secret.length < 32) {
    throw new Error(`${name} must be set to a secret of at least 32 characters.`);
  }
  return secret;
}

export function validateJwtSecrets() {
  getSecret("JWT_ACCESS_SECRET");
  getSecret("JWT_REFRESH_SECRET");
}

function tokenClaims(user, tokenType) {
  return {
    sub: user.id,
    email: user.email,
    role: user.role,
    tokenType
  };
}

export function createAuthTokens(user) {
  const accessToken = jwt.sign(tokenClaims(user, "access"), getSecret("JWT_ACCESS_SECRET"), {
    expiresIn: ACCESS_TOKEN_TTL
  });
  const refreshToken = jwt.sign(tokenClaims(user, "refresh"), getSecret("JWT_REFRESH_SECRET"), {
    expiresIn: REFRESH_TOKEN_TTL
  });
  return { accessToken, refreshToken };
}

export function verifyAuthToken(token, tokenType) {
  const secretName = tokenType === "access" ? "JWT_ACCESS_SECRET" : "JWT_REFRESH_SECRET";
  const payload = jwt.verify(token, getSecret(secretName));
  if (
    typeof payload === "string" ||
    payload.tokenType !== tokenType ||
    typeof payload.sub !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.role !== "string"
  ) {
    throw Object.assign(new Error("Invalid authentication token."), { status: 401 });
  }
  return payload;
}

export function hashRefreshToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function matchesRefreshToken(token, storedHash) {
  if (typeof storedHash !== "string") return false;
  const expectedHash = Buffer.from(storedHash, "hex");
  const actualHash = Buffer.from(hashRefreshToken(token), "hex");
  return expectedHash.length === actualHash.length && timingSafeEqual(expectedHash, actualHash);
}
