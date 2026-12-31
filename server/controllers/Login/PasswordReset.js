import bcrypt from "bcryptjs";
import { User } from "../../models/User.js";
import { assertMailConfigured } from "../../services/auth/mailer.js";
import { generateOtp } from "../../services/auth/otp.js";
import { passwordError } from "../../services/auth/passwordRules.js";
import { MAX_RESET_ATTEMPTS, resetExpiry, sendResetEmail } from "../../services/auth/passwordReset.js";

const RESEND_COOLDOWN_MS = 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Compared when there is no code on file, so both cases take the same time.
const UNUSED_HASH = bcrypt.hashSync("no-code", 10);

function invalid(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function readEmail(email) {
  if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
    throw invalid("Enter a valid email address.");
  }
  return email.trim().toLowerCase();
}

export async function forgotPassword(req, res, next) {
  try {
    const email = readEmail(req.body?.email);
    assertMailConfigured();

    const otp = generateOtp();
    const resetOtpHash = await bcrypt.hash(otp, 10);
    // Matching and saving in one step means two quick requests send one email.
    const user = await User.findOneAndUpdate(
      {
        email,
        $or: [
          { resetOtpSentAt: null },
          { resetOtpSentAt: { $lt: new Date(Date.now() - RESEND_COOLDOWN_MS) } }
        ]
      },
      {
        $set: {
          resetOtpHash,
          resetOtpExpiresAt: resetExpiry(),
          resetOtpSentAt: new Date(),
          resetOtpAttempts: 0
        }
      }
    );
    if (user) {
      // Not awaited: a slower reply would reveal that the account exists.
      sendResetEmail(user.email, otp).catch((error) =>
        console.error("Password reset email failed:", error.message)
      );
    }

    // The same answer for every address, so nobody can test who has an account.
    res.json({
      message: "If an account uses this email, a 6-digit code is on its way. It expires in 10 minutes."
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { otp, password, confirmPassword } = req.body ?? {};
    const email = readEmail(req.body?.email);
    if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      throw invalid("Enter the 6-digit code.");
    }
    if (typeof password !== "string") throw invalid("Enter a new password.");
    const weakPassword = passwordError(password);
    if (weakPassword) throw invalid(weakPassword);
    if (password !== confirmPassword) {
      throw invalid("Password and confirm password do not match.");
    }

    // Count the try before checking the code, so parallel guesses cannot skip the limit.
    const user = await User.findOneAndUpdate(
      {
        email,
        resetOtpHash: { $type: "string" },
        resetOtpExpiresAt: { $gt: new Date() },
        resetOtpAttempts: { $lt: MAX_RESET_ATTEMPTS }
      },
      { $inc: { resetOtpAttempts: 1 } }
    ).select("+resetOtpHash");
    const codeMatches = await bcrypt.compare(otp, user?.resetOtpHash ?? UNUSED_HASH);
    if (!user || !codeMatches) {
      throw invalid("This code is incorrect or has expired. After 5 tries you need a new code.");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // Matching the same hash again makes the code work only once.
    const updated = await User.findOneAndUpdate(
      { _id: user._id, resetOtpHash: user.resetOtpHash },
      {
        $set: {
          passwordHash,
          isVerified: true, // the code was read from this inbox
          resetOtpHash: null,
          resetOtpExpiresAt: null,
          otpHash: null,
          otpExpiresAt: null,
          refreshTokenHash: null // other devices cannot renew their session
        }
      }
    );
    if (!updated) throw invalid("This code was already used. Request a new code.");

    res.json({ message: "Your password was changed. Log in with the new one." });
  } catch (error) {
    next(error);
  }
}
