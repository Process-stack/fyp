import bcrypt from "bcryptjs";
import { User } from "../../models/User.js";
import { assertMailConfigured } from "../../services/auth/mailer.js";
import { passwordError } from "../../services/auth/passwordRules.js";
import {
  generateResetToken,
  hashResetToken,
  resetExpiry,
  sendResetEmail
} from "../../services/auth/passwordReset.js";

const RESEND_COOLDOWN_MS = 60 * 1000;

function invalid(message) {
  return Object.assign(new Error(message), { status: 400 });
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw invalid("Enter a valid email address.");
    }
    assertMailConfigured();

    const token = generateResetToken();
    // Matching and saving in one step means two quick requests send one email.
    const user = await User.findOneAndUpdate(
      {
        email: email.trim().toLowerCase(),
        $or: [
          { resetSentAt: null },
          { resetSentAt: { $lt: new Date(Date.now() - RESEND_COOLDOWN_MS) } }
        ]
      },
      {
        $set: {
          resetTokenHash: hashResetToken(token),
          resetExpiresAt: resetExpiry(),
          resetSentAt: new Date()
        }
      }
    );
    if (user) {
      // Not awaited: a slower reply would reveal that the account exists.
      sendResetEmail(user.email, token).catch((error) =>
        console.error("Password reset email failed:", error.message)
      );
    }

    // The same answer for every address, so nobody can test who has an account.
    res.json({
      message: "If an account uses this email, a reset link is on its way. It expires in 15 minutes."
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password, confirmPassword } = req.body ?? {};
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
      throw invalid("This reset link is invalid or has expired.");
    }
    if (typeof password !== "string") throw invalid("Enter a new password.");
    const weakPassword = passwordError(password);
    if (weakPassword) throw invalid(weakPassword);
    if (password !== confirmPassword) {
      throw invalid("Password and confirm password do not match.");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // Clearing the token in the same step makes the link work only once.
    const user = await User.findOneAndUpdate(
      { resetTokenHash: hashResetToken(token), resetExpiresAt: { $gt: new Date() } },
      {
        $set: {
          passwordHash,
          isVerified: true, // the link was opened from this inbox
          resetTokenHash: null,
          resetExpiresAt: null,
          otpHash: null,
          otpExpiresAt: null,
          refreshTokenHash: null // other devices cannot renew their session
        }
      }
    );
    if (!user) throw invalid("This reset link is invalid or has expired.");

    res.json({ message: "Your password was changed. Log in with the new one." });
  } catch (error) {
    next(error);
  }
}
