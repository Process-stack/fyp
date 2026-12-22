import { useEffect, useState, type FormEvent } from "react";
import { resendOtp, verifyOtp } from "../services/auth";
import AuthLayout from "./AuthLayout";

// Mirror the server default (OTP_TTL_SECONDS = 180).
const OTP_TTL_SECONDS = 180;

function formatTime(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return `${minutes}m ${rest}s`;
}

type Props = {
  email: string;
  onVerified: () => void;
  onChangeEmail: () => void;
};

export default function OtpPage({ email, onVerified, onChangeEmail }: Props) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [remaining, setRemaining] = useState(OTP_TTL_SECONDS);

  // Countdown mirrors the 3-minute server-side OTP lifetime.
  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const expired = remaining === 0;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (expired) {
      setError("This code has expired. Request a new verification code.");
      return;
    }
    const values = Object.fromEntries(
      new FormData(e.currentTarget),
    ) as Record<string, string>;

    setError("");
    setNotice("");
    setBusy(true);
    try {
      await verifyOtp(email, values.otp);
      onVerified();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Couldn’t verify the code. Try again.";
      setError(message);
      // If the server says expired, reveal the resend option even if the local
      // countdown is still running (e.g. slow email delivery).
      if (/expired/i.test(message)) setRemaining(0);
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setError("");
    setNotice("");
    setResending(true);
    try {
      const result = await resendOtp(email);
      setRemaining(OTP_TTL_SECONDS);
      setNotice(result.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t resend the code. Try again.",
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Verify your email</h1>
      <p className="sub">
        We sent a 6-digit code to <strong className="otp-email">{email}</strong>.
      </p>
      <form onSubmit={handleSubmit}>
        <label className="field">
          Verification code
          <input
            className="otp-code"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            required
            disabled={expired}
          />
        </label>
        <p className={`otp-hint ${expired ? "otp-expired" : ""}`}>
          {expired
            ? "This code has expired. Request a new one below."
            : `Code expires in ${formatTime(remaining)}.`}
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="otp-notice" role="status">
            {notice}
          </p>
        )}
        <button className="submit" disabled={busy || expired}>
          {busy ? "Verifying…" : expired ? "Code expired" : "Verify and continue"}
        </button>
        {expired && (
          <button
            type="button"
            className="submit resend-button"
            disabled={resending}
            onClick={handleResend}
          >
            {resending ? "Sending a new code…" : "Resend verification code"}
          </button>
        )}
      </form>
      <p className="foot">
        Wrong email?{" "}
        <button type="button" className="switch" onClick={onChangeEmail}>
          Create account again
        </button>
      </p>
    </AuthLayout>
  );
}
