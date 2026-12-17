import { useState, type FormEvent } from "react";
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

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
        <p className="otp-hint">The code expires in 5 minutes.</p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="submit" disabled={busy}>
          {busy ? "Verifying…" : "Verify and continue"}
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
