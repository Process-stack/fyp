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
