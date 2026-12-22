import bcrypt from "bcryptjs";
import { User } from "../../models/User.js";
import { generateOtp, hashOtp, otpExpiry, sendOtpEmail } from "../../services/auth/otp.js";

function invalidRegistration(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function getRegistrationData(body) {
  body ??= {};
  const { firstName, lastName, dob, address, email, password, confirmPassword } = body;
  if ([firstName, lastName, dob, address, email, password, confirmPassword].some(
    (value) => typeof value !== "string" || !value.trim()
  )) {
    throw invalidRegistration(
      "First name, last name, date of birth, address, email, password, and confirm password are required."
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
    throw invalidRegistration("Enter a valid email address.");
  }
  if (firstName.trim().length > 80 || lastName.trim().length > 80 || address.trim().length > 500) {
    throw invalidRegistration("Name or address exceeds the allowed length.");
  }
  const dateOfBirth = new Date(dob);
  if (Number.isNaN(dateOfBirth.getTime()) || dateOfBirth > new Date()) {
    throw invalidRegistration("Enter a valid date of birth that is not in the future.");
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw invalidRegistration("Password must be no more than 72 bytes.");
  }
  if (password.length < 8) {
    throw invalidRegistration("Password must be at least 8 characters long.");
  }
  if (password !== confirmPassword) {
    throw invalidRegistration("Password and confirm password do not match.");
  }
  return {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    dob: dateOfBirth,
    address: address.trim(),
    email: normalizedEmail,
    password
  };
}

export async function registerUser(req, res, next) {
  try {
    const registration = getRegistrationData(req.body);
    const existingUser = await User.findOne({ email: registration.email }).select("_id");
    if (existingUser) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const otp = generateOtp();
    try {
      await sendOtpEmail(registration.email, otp);
    } catch (error) {
      if (error.status === 503) throw error;
      throw Object.assign(
        new Error("Could not send the verification email. Try again."),
        { status: 502 }
      );
    }

    const passwordHash = await bcrypt.hash(registration.password, 12);
    const user = new User({
      firstName: registration.firstName,
      lastName: registration.lastName,
      dob: registration.dob,
      address: registration.address,
      email: registration.email,
      passwordHash,
      role: "user",
      isVerified: false,
      otpHash: hashOtp(otp),
      otpExpiresAt: otpExpiry(),
      otpSentAt: new Date()
    });
    await user.save();

    // isVerified is returned so clients (and API demos in Postman) can see that
    // a newly registered account stays unverified until the OTP is confirmed.
    res.status(201).json({
      email: user.email,
      isVerified: user.isVerified,
      message: "A verification code was sent to your email. Verify it before logging in."
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    next(error);
  }
}