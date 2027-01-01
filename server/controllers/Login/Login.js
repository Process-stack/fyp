import bcrypt from "bcryptjs";
import { User } from "../../models/User.js";
import { moveGuestAnalyses, readGuestId } from "../../services/access/guests.js";
import { clearAuthCookies, setAuthCookies } from "../../services/auth/cookies.js";
import {
  createAuthTokens,
  hashRefreshToken,
  matchesRefreshToken,
  verifyAuthToken
} from "../../services/auth/tokens.js";

function publicUser(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    dob: user.dob,
    address: user.address,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    profile: user.profile,
    staffProfile: user.staffProfile
  };
}

function isInvalidToken(error) {
  return error.name === "TokenExpiredError" || error.name === "JsonWebTokenError";
}

export async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      "+passwordHash +refreshTokenHash"
    );
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }
    if (!user.isVerified) {
      return res.status(403).json({ error: "Verify your email before logging in." });
    }

    const tokens = createAuthTokens(user);
    user.refreshTokenHash = hashRefreshToken(tokens.refreshToken);
    await user.save();
    await moveGuestAnalyses(readGuestId(req), user);
    setAuthCookies(res, tokens);
    res.json({ user: publicUser(user), accessToken: tokens.accessToken });
  } catch (error) {
    next(error);
  }
}

export async function refreshAccessToken(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return res.status(401).json({ error: "Refresh token is required." });

    let payload;
    try {
      payload = verifyAuthToken(token, "refresh");
    } catch (error) {
      if (isInvalidToken(error) || error.status === 401) {
        clearAuthCookies(res);
        return res.status(401).json({ error: "Refresh token is invalid or expired." });
      }
      throw error;
    }

    const user = await User.findById(payload.sub).select("+refreshTokenHash");
    if (!user || !matchesRefreshToken(token, user.refreshTokenHash)) {
      clearAuthCookies(res);
      return res.status(401).json({ error: "Refresh token is invalid or expired." });
    }

    const tokens = createAuthTokens(user);
    user.refreshTokenHash = hashRefreshToken(tokens.refreshToken);
    await user.save();
    setAuthCookies(res, tokens);
    res.json({ user: publicUser(user), accessToken: tokens.accessToken });
  } catch (error) {
    next(error);
  }
}

export async function logoutUser(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      try {
        const payload = verifyAuthToken(token, "refresh");
        const user = await User.findById(payload.sub).select("+refreshTokenHash");
        if (user && matchesRefreshToken(token, user.refreshTokenHash)) {
          user.refreshTokenHash = null;
          await user.save();
        }
      } catch (error) {
        if (!isInvalidToken(error) && error.status !== 401) throw error;
      }
    }
    clearAuthCookies(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.auth.sub);
    if (!user) return res.status(401).json({ error: "User account is no longer available." });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}