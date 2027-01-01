import { GUEST_COOKIE_DAYS } from "../../config/plans.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/"
};

export function setAuthCookies(res, tokens) {
  res.cookie("accessToken", tokens.accessToken, {
    ...cookieOptions,
    maxAge: 24 * 60 * 60 * 1000
  });
  res.cookie("refreshToken", tokens.refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export function setGuestCookie(res, guestId) {
  res.cookie("guestId", guestId, {
    ...cookieOptions,
    maxAge: GUEST_COOKIE_DAYS * 24 * 60 * 60 * 1000
  });
}

export function clearAuthCookies(res) {
  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);
}
