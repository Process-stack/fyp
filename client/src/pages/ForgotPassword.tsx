import { useState, type FormEvent } from "react";
import { forgotPassword } from "../services/auth";
import AuthLayout from "./AuthLayout";

type Props = {
  onCodeSent: (email: string, message: string) => void;
  onBackToLogin: () => void;
};

export default function ForgotPassword({ onCodeSent, onBackToLogin }: Props) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    setError("");
    setBusy(true);
    try {
      onCodeSent(email, (await forgotPassword(email)).message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t send the code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Forgot your password?</h1>
      <p className="sub">Enter your email and we’ll send you a 6-digit code.</p>
      <form onSubmit={handleSubmit}>
        <label className="field">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="alex.morgan@gmail.com"
            required
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="submit" disabled={busy}>
          {busy ? "Sending…" : "Send code"}
        </button>
      </form>
      <p className="foot">
        <button type="button" className="switch" onClick={onBackToLogin}>
          Back to log in
        </button>
      </p>
    </AuthLayout>
  );
}
