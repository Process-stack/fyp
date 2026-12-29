import { useState } from "react";
import { login, register, type User } from "../services/auth";
import Login, { type LoginValues } from "./Login";
import OtpPage from "./OtpPage";
import Signup, { type SignupValues } from "./Signup";
import "./auth.css";

export default function AuthPage({
  onSignedIn,
  notice,
}: {
  onSignedIn: (user: User) => void;
  notice?: string;
}) {
  const [isSignup, setIsSignup] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  if (pendingEmail) {
    return (
      <OtpPage
        email={pendingEmail}
        onVerified={() => {
          setPendingEmail(null);
          setIsSignup(false);
        }}
        onChangeEmail={() => setPendingEmail(null)}
      />
    );
  }

  if (isSignup) {
    return (
      <Signup
        onSwitchToLogin={() => setIsSignup(false)}
        onSubmit={async (details: SignupValues) => {
          const result = await register(details);
          setPendingEmail(result.email);
        }}
      />
    );
  }

  return (
    <Login
      notice={notice}
      onSwitchToSignup={() => setIsSignup(true)}
      onSubmit={async (details: LoginValues) => {
        onSignedIn(await login(details.email, details.password));
      }}
    />
  );
}
