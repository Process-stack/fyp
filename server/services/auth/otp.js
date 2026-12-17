import crypto from "node:crypto";
import nodemailer from "nodemailer";

const OTP_LENGTH = 6;
const OTP_TTL_MS = 5 * 60 * 1000;

let transporter;

export function generateOtp() {
  return String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");
}

export function hashOtp(otp) {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

export function verifyOtp(otp, hash) {
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp) || typeof hash !== "string") return false;
  const supplied = Buffer.from(hashOtp(otp), "hex");
  const expected = Buffer.from(hash, "hex");
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

export function otpExpiry() {
  return new Date(Date.now() + OTP_TTL_MS);
}

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw Object.assign(
      new Error("Email verification is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS."),
      { status: 503 }
    );
  }
  const port = Number(SMTP_PORT || 587);
  transporter ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  return transporter;
}

export async function sendOtpEmail(email, otp) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await getTransporter().sendMail({
    from,
    to: email,
    subject: "Your ResumeLens verification code",
    text: `Your verification code is ${otp}. It expires in 5 minutes. If you did not create this account, you can ignore this email.`,
    html: `<p>Your verification code is <strong>${otp}</strong>.</p><p>It expires in 5 minutes. If you did not create this account, you can ignore this email.</p>`
  });
}
