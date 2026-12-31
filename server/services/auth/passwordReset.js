import { sendMail } from "./mailer.js";

const RESET_TTL_MINUTES = 10;
// A 6-digit code can be guessed, so each code allows only a few tries.
export const MAX_RESET_ATTEMPTS = 5;

export function resetExpiry() {
  return new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);
}

export async function sendResetEmail(email, otp) {
  const note = `It expires in ${RESET_TTL_MINUTES} minutes. If you did not ask to reset your password, ignore this email and do not share the code.`;
  await sendMail({
    to: email,
    subject: "Your ResumeLens password reset code",
    text: `Your password reset code is ${otp}. ${note}`,
    html: `<p>Your password reset code is <strong>${otp}</strong>.</p><p>${note}</p>`
  });
}
