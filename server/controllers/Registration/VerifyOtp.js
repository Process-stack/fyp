import { User } from "../../models/User.js";
import { verifyOtp } from "../../services/auth/otp.js";

function invalid(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

export async function verifyRegistrationOtp(req, res, next) {
  try {
    const { email, otp } = req.body ?? {};
    if (typeof email !== "string" || typeof otp !== "string") {
      throw invalid("Email and verification code are required.");
    }
    if (!/^\d{6}$/.test(otp)) throw invalid("Enter the 6-digit verification code.");

    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select("+otpHash +otpExpiresAt");
    if (!user) throw invalid("No pending verification was found for this email.", 404);
    if (user.isVerified) {
      return res.json({ verified: true, isVerified: true, email: user.email });
    }
    if (!user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      throw invalid("This code has expired. Register again to get a new one.");
    }
    if (!verifyOtp(otp, user.otpHash)) throw invalid("Incorrect verification code.");

    user.isVerified = true;
    user.otpHash = null;
    user.otpExpiresAt = null;
    await user.save();

    res.json({ verified: true, isVerified: true, email: user.email });
  } catch (error) {
    next(error);
  }
}
