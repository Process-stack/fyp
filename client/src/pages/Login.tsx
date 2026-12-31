import { useState, type FormEvent } from "react";
import { ApiError } from "../services/auth";
import AuthLayout from "./AuthLayout";

export type LoginValues = { email: string; password: string };

type Props = {
  onSubmit: (values: LoginValues) => Promise<void>;
  onSwitchToSignup: () => void;
  onForgotPassword: () => void;
  notice?: string;
  success?: string;
};

export default function Login({
  onSubmit,
  onSwitchToSignup,
  onForgotPassword,
  notice,
  success,
}: Props) {
  const [error, setError] = useState("");
  const [invalidCredentials, setInvalidCredentials] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(
      new FormData(e.currentTarget),
    ) as LoginValues;

    setError("");
    setInvalidCredentials(false);
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // Deliberately generic: both fields are marked so the message never
        // reveals whether the email or the password was the problem.
        setError("Email or password is incorrect.");
        setInvalidCredentials(true);
      } else {
        setError(
          err instanceof Error ? err.message : "Couldn’t log you in. Try again.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Welcome back</h1>
      <p className="sub">Log in to check your resume.</p>
      {notice && (
        <p className="error" role="status">
          {notice}
        </p>
      )}
      {success && <p className="success" role="status">{success}</p>}
      <form onSubmit={handleSubmit}>
        <label className="field">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="alex.morgan@gmail.com"
            required
            className={invalidCredentials ? "input-error" : undefined}
            aria-invalid={invalidCredentials}
            onChange={() => setInvalidCredentials(false)}
          />
        </label>
        <label className="field">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            className={invalidCredentials ? "input-error" : undefined}
            aria-invalid={invalidCredentials}
            onChange={() => setInvalidCredentials(false)}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="switch forgot-link" onClick={onForgotPassword}>
          Forgot password?
        </button>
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
