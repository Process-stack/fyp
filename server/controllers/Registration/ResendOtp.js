import { User } from "../../models/User.js";
import { generateOtp, hashOtp, otpExpiry, sendOtpEmail } from "../../services/auth/otp.js";

const RESEND_COOLDOWN_MS = 20 * 1000;

function invalid(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

export async function resendRegistrationOtp(req, res, next) {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== "string" || !email.trim()) {
      throw invalid("Email is required.");
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
      throw invalid("Enter a valid email address.");
    }

    const user = await User.findOne({ email: normalizedEmail })
      .select("+otpHash +otpExpiresAt +otpSentAt");
    if (!user) throw invalid("No pending verification was found for this email.", 404);
    if (user.isVerified) {
      return res.json({
        email: user.email,
        isVerified: true,
        message: "This email is already verified. You can log in."
      });
    }
    if (user.otpSentAt && Date.now() - user.otpSentAt.getTime() < RESEND_COOLDOWN_MS) {
      throw invalid("Please wait a few seconds before requesting another code.", 429);
    }

    // Send before saving so a delivery failure does not invalidate the existing code.
    const otp = generateOtp();
    try {
      await sendOtpEmail(user.email, otp);
    } catch (error) {
      if (error.status === 503) throw error;
      throw Object.assign(
        new Error("Could not send the verification email. Try again."),
        { status: 502 }
      );
    }

    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = otpExpiry();
    user.otpSentAt = new Date();
    await user.save();

    res.json({
      email: user.email,
      isVerified: false,
      message: "A new verification code was sent to your email."
    });
  } catch (error) {
    next(error);
  }
}
