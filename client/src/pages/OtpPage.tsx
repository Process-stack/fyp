import { useEffect, useState, type FormEvent } from "react";
import { verifyOtp } from "../services/auth";
import AuthLayout from "./AuthLayout";

type Props = {
  email: string;
  onVerified: () => void;
  onChangeEmail: () => void;
};

export default function OtpPage({ email, onVerified, onChangeEmail }: Props) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(30);

  // Mirror the server's 30-second OTP lifetime with a visible countdown.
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
      setError("This code has expired. Register again to get a new one.");
      return;
    }
    const values = Object.fromEntries(
      new FormData(e.currentTarget),
    ) as Record<string, string>;

    setError("");
    setBusy(true);
    try {
      await verifyOtp(email, values.otp);
      onVerified();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t verify the code. Try again.",
      );
    } finally {
      setBusy(false);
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
          />
        </label>
        <p className={`otp-hint ${expired ? "otp-expired" : ""}`}>
          {expired
            ? "This code has expired. Register again to get a new one."
            : `Code expires in ${remaining}s.`}
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="submit" disabled={busy || expired}>
          {busy ? "Verifying…" : expired ? "Code expired" : "Verify and continue"}
        </button>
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
