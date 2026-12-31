import { useState } from "react";
import { ApiError, login, register, resendOtp, type User } from "../services/auth";
import ForgotPassword from "./ForgotPassword";
import Login, { type LoginValues } from "./Login";
import OtpPage from "./OtpPage";
import ResetPassword from "./ResetPassword";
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
  const [isForgot, setIsForgot] = useState(false);
  const [reset, setReset] = useState<{ email: string; message: string } | null>(null);
  const [success, setSuccess] = useState("");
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

  if (reset) {
    return (
      <ResetPassword
        {...reset}
        onDone={(message) => {
          setSuccess(message);
          setReset(null);
        }}
        onBackToLogin={() => setReset(null)}
      />
    );
  }

  if (isForgot) {
    return (
      <ForgotPassword
        onCodeSent={(email, message) => {
          setIsForgot(false);
          setReset({ email, message });
        }}
        onBackToLogin={() => setIsForgot(false)}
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
      success={success}
      onForgotPassword={() => {
        setSuccess("");
        setIsForgot(true);
      }}
      onSwitchToSignup={() => setIsSignup(true)}
      onSubmit={async (details: LoginValues) => {
        try {
          onSignedIn(await login(details.email, details.password));
        } catch (error) {
          // 403 means the password was right but the email was never verified.
          // Send a new code and open the code screen instead of leaving a dead end.
          if (!(error instanceof ApiError) || error.status !== 403) throw error;
          try {
            await resendOtp(details.email);
          } catch (resendError) {
            // 429: a code was sent seconds ago and is still valid.
            if (!(resendError instanceof ApiError) || resendError.status !== 429) throw resendError;
          }
          setPendingEmail(details.email);
        }
      }}
    />
  );
}
