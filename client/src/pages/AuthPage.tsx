import { useState } from "react";
import { login, register, type User } from "../services/auth";
import Login, { type LoginValues } from "./Login";
import Signup, { type SignupValues } from "./Signup";
import "./auth.css";

export default function AuthPage({
  onSignedIn,
}: {
  onSignedIn: (user: User) => void;
}) {
  const [isSignup, setIsSignup] = useState(false);

  if (isSignup) {
    return (
      <Signup
        onSwitchToLogin={() => setIsSignup(false)}
        onSubmit={async (details: SignupValues) => {
          onSignedIn(await register(details));
        }}
      />
    );
  }

  return (
    <Login
      onSwitchToSignup={() => setIsSignup(true)}
      onSubmit={async (details: LoginValues) => {
        onSignedIn(await login(details.email, details.password));
      }}
    />
  );
}
