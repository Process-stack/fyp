import { useState, type FormEvent, type InputHTMLAttributes } from "react";
import AuthLayout from "./AuthLayout";

const PLACEHOLDER_EMAIL_LOCALS = new Set([
  "test",
  "testuser",
  "testing",
  "demo",
  "example",
  "sample",
  "dummy",
  "fake",
  "placeholder",
  "pro",
  "yourname",
  "youremail",
  "firstname.lastname",
  "john.doe",
  "jane.doe",
  "user",
  "username",
  "abc",
  "xyz",
  "asdf",
  "qwerty",
  "no-reply",
  "noreply",
]);

const PLACEHOLDER_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.net",
  "example.org",
  "test.com",
  "demo.com",
  "sample.com",
  "dummy.com",
  "placeholder.com",
  "domain.com",
  "yourdomain.com",
]);

function isPlaceholderEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  const separator = normalized.lastIndexOf("@");
  if (separator <= 0) return false;

  const local = normalized.slice(0, separator).split("+")[0];
  const domain = normalized.slice(separator + 1);

  return (
    PLACEHOLDER_EMAIL_LOCALS.has(local) ||
    PLACEHOLDER_EMAIL_DOMAINS.has(domain) ||
    /\.(test|invalid|example|localhost)$/.test(domain)
  );
}

function getPasswordError(password: string) {
  const problems: string[] = [];
  if (password.length < 8) problems.push("at least 8 characters");
  if (!/[a-z]/.test(password)) problems.push("a lowercase letter");
  if (!/[A-Z]/.test(password)) problems.push("an uppercase letter");
  if (!/\d/.test(password)) problems.push("a number");
  if (!/[^A-Za-z0-9]/.test(password)) problems.push("a special character");
  if (new TextEncoder().encode(password).length > 72) problems.push("no more than 72 bytes");
  return problems.length ? `Password must contain ${problems.join(", ")}.` : "";
}

export type SignupValues = {
  firstName: string;
  lastName: string;
  email: string;
  dob: string;
  address: string;
  password: string;
  confirmPassword: string;
};

type FieldName = keyof SignupValues;

// Map a server-side validation message to the inputs it refers to, so a
// rejected submission highlights the actual problem area instead of only
// printing a message.
function fieldsForServerError(message: string): FieldName[] {
  if (/email already exists/i.test(message)) return ["email"];
  if (/valid email/i.test(message)) return ["email"];
  if (/date of birth/i.test(message)) return ["dob"];
  if (/name or address exceeds/i.test(message)) {
    return ["firstName", "lastName", "address"];
  }
  if (/confirm password do not match/i.test(message)) {
    return ["password", "confirmPassword"];
  }
  if (/password/i.test(message)) return ["password"];
  return [];
}

type Props = {
  onSubmit: (values: SignupValues) => Promise<void>;
  onSwitchToLogin: () => void;
};

function Field({
  label,
  invalid,
  onCorrect,
  onChange,
  ...props
}: {
  label: string;
  invalid?: boolean;
  onCorrect?: () => void;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      {label}
      <input
        required
        {...props}
        className={invalid ? "input-error" : undefined}
        aria-invalid={invalid}
        onChange={(event) => {
          onChange?.(event);
          onCorrect?.();
        }}
      />
    </label>
  );
}

export default function Signup({ onSubmit, onSwitchToLogin }: Props) {
  const [error, setError] = useState("");
  const [invalidFields, setInvalidFields] = useState<FieldName[]>([]);
  const [busy, setBusy] = useState(false);

  const invalid = (name: FieldName) => invalidFields.includes(name);
  const clearInvalid = () => setInvalidFields([]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(
      new FormData(e.currentTarget),
    ) as Record<string, string>;
    const values = data as unknown as SignupValues;

    setInvalidFields([]);
    if (isPlaceholderEmail(values.email)) {
      setError("Please enter a real email address, not a placeholder or test email.");
      setInvalidFields(["email"]);
      return;
    }

    const passwordError = getPasswordError(values.password);
    if (passwordError) {
      setError(passwordError);
      setInvalidFields(["password"]);
      return;
    }

    if (values.password !== values.confirmPassword) {
      setError("Passwords don’t match.");
      setInvalidFields(["password", "confirmPassword"]);
      return;
    }

    setError("");
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Couldn’t create your account. Try again.";
      setError(message);
      setInvalidFields(fieldsForServerError(message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Create your account</h1>
      <p className="sub">Check your resume against a job description.</p>
      <form onSubmit={handleSubmit}>
        <div className="row">
          <Field
            label="First name"
            name="firstName"
            autoComplete="given-name"
            placeholder="Alex"
            maxLength={80}
            invalid={invalid("firstName")}
            onCorrect={clearInvalid}
          />
          <Field
            label="Last name"
            name="lastName"
            autoComplete="family-name"
            placeholder="Morgan"
            maxLength={80}
            invalid={invalid("lastName")}
            onCorrect={clearInvalid}
          />
        </div>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="alex.morgan@gmail.com"
          invalid={invalid("email")}
          onCorrect={clearInvalid}
        />
        <div className="row">
          <Field
            label="Date of birth"
            name="dob"
            type="date"
            autoComplete="bday"
            placeholder="YYYY-MM-DD"
            max={new Date().toISOString().slice(0, 10)}
            invalid={invalid("dob")}
            onCorrect={clearInvalid}
          />
          <Field
            label="Address"
            name="address"
            autoComplete="street-address"
            placeholder="Kathmandu, Nepal"
            maxLength={500}
            invalid={invalid("address")}
            onCorrect={clearInvalid}
          />
        </div>
        <div className="role-group">
          <div className="role-display">
            <span className="role-label">Account role</span>
            <span className="role-value">Job seeker (user)</span>
          </div>
          <p className="role-hint">
            Admin access is granted by invitation from a super admin. Employees are promoted by an admin.
          </p>
        </div>
        <div className="row">
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={8}
            invalid={invalid("password")}
            onCorrect={clearInvalid}
          />
          <Field
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            minLength={8}
            invalid={invalid("confirmPassword")}
            onCorrect={clearInvalid}
          />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="submit" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="foot">
        Already registered?{" "}
        <button
          type="button"
          className="switch"
          onClick={onSwitchToLogin}
        >
          Log in
        </button>
      </p>
    </AuthLayout>
  );
}

