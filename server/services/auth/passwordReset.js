import crypto from "node:crypto";
import { sendMail } from "./mailer.js";

const RESET_TTL_MINUTES = 15;

export function generateResetToken() {
  return crypto.randomBytes(32).toString("hex");
}

// Only the hash is stored, so a leaked database cannot be used to reset passwords.
export function hashResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function resetExpiry() {
  return new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);
}

// The token sits after "#", which browsers never send to a server, so it stays
// out of access logs.
export function buildResetLink(token) {
  const appUrl = (process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
  return `${appUrl}/#reset-password=${token}`;
}

export async function sendResetEmail(email, token) {
  const link = buildResetLink(token);
  await sendMail({
    to: email,
    subject: "Reset your ResumeLens password",
    text: `Open this link to choose a new password: ${link}\n\nIt works once and expires in ${RESET_TTL_MINUTES} minutes. If you did not ask for this, you can ignore this email.`,
    html: `<p><a href="${link}">Choose a new password</a></p><p>The link works once and expires in ${RESET_TTL_MINUTES} minutes. If you did not ask for this, you can ignore this email.</p>`
  });
}
