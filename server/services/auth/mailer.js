import nodemailer from "nodemailer";

let transporter;

export function assertMailConfigured() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw Object.assign(
      new Error("Email is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS."),
      { status: 503 }
    );
  }
}

export async function sendMail(message) {
  assertMailConfigured();
  const port = Number(process.env.SMTP_PORT || 587);
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    ...message
  });
}
