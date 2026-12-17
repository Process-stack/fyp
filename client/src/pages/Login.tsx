import { useState, type FormEvent } from "react";
import AuthLayout from "./AuthLayout";

export type LoginValues = { email: string; password: string };

type Props = {
  onSubmit: (values: LoginValues) => Promise<void>;
  onSwitchToSignup: () => void;
};

export default function Login({ onSubmit, onSwitchToSignup }: Props) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(
      new FormData(e.currentTarget),
    ) as LoginValues;

    setError("");
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t log you in. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Welcome back</h1>
      <p className="sub">Log in to check your resume.</p>
      <form onSubmit={handleSubmit}>
        <label className="field">
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="submit" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="foot">
        New to ResumeLens?{" "}
        <button type="button" className="switch" onClick={onSwitchToSignup}>
          Create an account
        </button>
      </p>
    </AuthLayout>
  );
}
