import { useState, type FormEvent } from "react";
import { forgotPassword } from "../services/auth";
import AuthLayout from "./AuthLayout";

export default function ForgotPassword({ onBackToLogin }: { onBackToLogin: () => void }) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    setError("");
    setNotice("");
    setBusy(true);
    try {
      setNotice((await forgotPassword(email)).message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t send the link. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Forgot your password?</h1>
      <p className="sub">Enter your email and we’ll send you a link to choose a new one.</p>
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
        {notice && <p className="success" role="status">{notice}</p>}
        <button className="submit" disabled={busy}>
          {busy ? "Sending…" : "Send reset link"}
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
