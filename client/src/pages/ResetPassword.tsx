import { useState, type FormEvent } from "react";
import { resetPassword } from "../services/auth";
import { getPasswordError } from "../services/passwordRules";
import AuthLayout from "./AuthLayout";

type Props = {
  token: string;
  onDone: (message: string) => void;
  onRequestNewLink: () => void;
};

export default function ResetPassword({ token, onDone, onRequestNewLink }: Props) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // An incomplete link is caught here; a used or expired one by the server.
  const [linkInvalid, setLinkInvalid] = useState(!/^[a-f0-9]{64}$/.test(token));

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password"));
    const confirmPassword = String(data.get("confirmPassword"));

    const passwordError = getPasswordError(password);
    if (passwordError) return setError(passwordError);
    if (password !== confirmPassword) return setError("Passwords don’t match.");

    setError("");
    setBusy(true);
    try {
      onDone((await resetPassword(token, password, confirmPassword)).message);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn’t change your password. Try again.";
      if (/reset link/i.test(message)) setLinkInvalid(true);
      else setError(message);
    } finally {
      setBusy(false);
    }
  }

  if (linkInvalid) {
    return (
      <AuthLayout>
        <h1>Invalid reset link</h1>
        <p className="sub">This link is incomplete, already used or older than 15 minutes.</p>
        <form onSubmit={(e) => { e.preventDefault(); onRequestNewLink(); }}>
          <button className="submit">Request a new link</button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1>Choose a new password</h1>
      <p className="sub">
        Use at least 8 characters with upper and lower case letters, a number and a special character.
      </p>
      <form onSubmit={handleSubmit}>
        <label className="field">
          New password
          <input name="password" type="password" autoComplete="new-password" required />
        </label>
        <label className="field">
          Confirm new password
          <input name="confirmPassword" type="password" autoComplete="new-password" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="submit" disabled={busy}>
          {busy ? "Saving…" : "Save new password"}
        </button>
      </form>
    </AuthLayout>
  );
}
