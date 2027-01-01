import { readGuestId } from "../services/access/guests.js";
import { verifyAuthToken } from "../services/auth/tokens.js";

export function authenticate(req, res, next) {
  const authorization = req.get("authorization");
  let token = req.cookies?.accessToken;
  if (authorization !== undefined) {
    const bearerToken = /^Bearer\s+(\S+)$/i.exec(authorization)?.[1];
    if (!bearerToken) return res.status(401).json({ error: "Authentication is required." });
    token = bearerToken;
  }
  if (!token) return res.status(401).json({ error: "Authentication is required." });

  try {
    req.auth = verifyAuthToken(token, "access");
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return res.status(401).json({ error: "Authentication token is invalid or expired." });
    }
    next(error);
  }
}

// For the few routes that also work without an account. Any sign of a login, even an
// expired one, still goes through authenticate, so a user is never treated as a guest.
export function authenticateOrGuest(req, res, next) {
  const { accessToken, refreshToken } = req.cookies ?? {};
  if (req.get("authorization") !== undefined || accessToken || refreshToken) {
    return authenticate(req, res, next);
  }
  req.guestId = readGuestId(req);
  next();
}
