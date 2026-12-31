import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  refreshAccessToken
} from "../controllers/Login/Login.js";
import { forgotPassword, resetPassword } from "../controllers/Login/PasswordReset.js";
import { registerUser } from "../controllers/Registration/Registeration.js";
import { resendRegistrationOtp } from "../controllers/Registration/ResendOtp.js";
import { verifyRegistrationOtp } from "../controllers/Registration/VerifyOtp.js";
import { authenticate } from "../middleware/authenticate.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Try again later." }
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many verification attempts. Try again later." }
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many password reset attempts. Try again later." }
});

router.post("/register", loginLimiter, registerUser);
router.post("/verify-otp", otpLimiter, verifyRegistrationOtp);
router.post("/resend-otp", otpLimiter, resendRegistrationOtp);
router.post("/login", loginLimiter, loginUser);
router.post("/forgot-password", resetLimiter, forgotPassword);
router.post("/reset-password", resetLimiter, resetPassword);
router.post("/refresh", refreshAccessToken);
router.post("/logout", logoutUser);
router.get("/me", authenticate, getCurrentUser);

export default router;
