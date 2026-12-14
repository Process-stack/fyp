import { useState, type FormEvent } from "react";
import { login, register, type User } from "../services/auth";
import "./auth.css";

const empty = {
  firstName: "",
  lastName: "",
  dob: "",
  address: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function AuthPage({
  onSignedIn,
}: {
  onSignedIn: (user: User) => void;
}) {
  const [isSignup, setIsSignup] = useState(false);
  const [values, setValues] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function field(
    name: keyof typeof empty,
    label: string,
    type = "text",
    extra = {},
  ) {
    return (
      <label>
        {label}
        <input
          type={type}
          required
          value={values[name]}
          onChange={(e) => setValues({ ...values, [name]: e.target.value })}
          {...extra}
        />
      </label>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (isSignup && values.password !== values.confirmPassword) {
      setError("The two passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      onSignedIn(
        isSignup
          ? await register(values)
          : await login(values.email, values.password),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <aside>
        <strong>ResumeLens</strong>
        <p>See how your resume matches a job, and why it scored that way.</p>
        <ul>
          <li>Keywords from the job description</li>
          <li>Headings an ATS can read</li>
          <li>Spacing and layout</li>
        </ul>
      </aside>

      <form onSubmit={handleSubmit}>
        <h1>{isSignup ? "Create your account" : "Log in"}</h1>

        {isSignup && (
          <>
            <div className="names">
              {field("firstName", "First name", "text", {
                maxLength: 80,
                autoComplete: "given-name",
              })}
              {field("lastName", "Last name", "text", {
                maxLength: 80,
                autoComplete: "family-name",
              })}
            </div>
            {field("dob", "Date of birth", "date", {
              max: new Date().toISOString().slice(0, 10),
            })}
            {field("address", "Address", "text", {
              maxLength: 500,
              autoComplete: "street-address",
            })}
          </>
        )}

        {field("email", "Email", "email", { autoComplete: "email" })}
        {field("password", "Password", "password", {
          minLength: isSignup ? 8 : undefined,
          autoComplete: isSignup ? "new-password" : "current-password",
        })}
        {isSignup &&
          field("confirmPassword", "Confirm password", "password", {
            autoComplete: "new-password",
          })}

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button className="submit" disabled={busy}>
          {busy ? "Please wait…" : isSignup ? "Create account" : "Log in"}
        </button>

        <button
          type="button"
          className="switch"
          disabled={busy}
          onClick={() => {
            setIsSignup(!isSignup);
            setError("");
          }}
        >
          {isSignup
            ? "Already registered? Log in"
            : "New here? Create an account"}
        </button>
      </form>
    </main>
  );
}
