import { verifyAuthToken } from "../services/auth/tokens.js";

export function authenticate(req, res, next) {
  const token = req.cookies?.accessToken;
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
