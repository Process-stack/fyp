import { useEffect, useState, type FormEvent } from "react";
import { forgotPassword, resetPassword } from "../services/auth";
import { getPasswordError } from "../services/passwordRules";
import AuthLayout from "./AuthLayout";

// Matches RESEND_COOLDOWN_MS on the server.
const RESEND_SECONDS = 60;

type Props = {
  email: string;
  message: string;
  onDone: (message: string) => void;
  onBackToLogin: () => void;
};

export default function ResetPassword({ email, message, onDone, onBackToLogin }: Props) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(message);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    const timer = setInterval(() => setWait((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password"));
    const confirmPassword = String(data.get("confirmPassword"));

    setNotice("");
    const passwordError = getPasswordError(password);
    if (passwordError) return setError(passwordError);
    if (password !== confirmPassword) return setError("Passwords don’t match.");

    setError("");
    setBusy(true);
    try {
      onDone((await resetPassword(email, String(data.get("otp")), password, confirmPassword)).message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t change your password. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      setNotice((await forgotPassword(email)).message);
      setWait(RESEND_SECONDS);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t send a new code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Choose a new password</h1>
      <p className="sub">
        Enter the code sent to <strong className="otp-email">{email}</strong>.
      </p>
      <form onSubmit={handleSubmit}>
        {notice && <p className="success" role="status">{notice}</p>}
        <label className="field">
          6-digit code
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
          />
        </label>
        <label className="field">
          New password
          <input name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" required />
        </label>
        <label className="field">
          Confirm new password
          <input name="confirmPassword" type="password" autoComplete="new-password" placeholder="Re-enter your password" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="submit" disabled={busy}>
          {busy ? "Please wait…" : "Save new password"}
        </button>
      </form>
      <p className="foot">
        {wait > 0 ? `You can ask for a new code in ${wait}s. ` : (
          <><button type="button" className="switch" disabled={busy} onClick={handleResend}>Send a new code</button>{" · "}</>
        )}
        <button type="button" className="switch" onClick={onBackToLogin}>Back to log in</button>
      </p>
    </AuthLayout>
  );
}
