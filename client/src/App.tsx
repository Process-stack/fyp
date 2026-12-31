import { useEffect, useState } from "react";
import AuthPage from "./pages/AuthPage";
import ResetPassword from "./pages/ResetPassword";
import WorkspacePage from "./pages/WorkspacePage";
import { logout, restoreSession, SESSION_EXPIRED, type User } from "./services/auth";

// Run once: StrictMode repeats effects, and two refresh calls would clash.
const sessionCheck = restoreSession();

const RESET_LINK = /^#reset-password=?(.*)$/;

// Returns the token from an emailed link, "" if the link is cut short, or null
// when the page was opened normally.
function readResetToken() {
  return RESET_LINK.exec(window.location.hash)?.[1] ?? null;
}

export default function App() {
  const [resetToken, setResetToken] = useState(readResetToken);
  const [resetMessage, setResetMessage] = useState("");
  const [requestNewLink, setRequestNewLink] = useState(false);
  const [user, setUser] = useState<User | null | undefined>(undefined);

  const [expired, setExpired] = useState(false);

  useEffect(() => {
    sessionCheck.then(setUser);
  }, []);

  // Covers a reset link pasted into a tab where the app is already open.
  useEffect(() => {
    const onHashChange = () => {
      const token = readResetToken();
      if (token !== null) setResetToken(token);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function closeReset() {
    window.history.replaceState(null, "", window.location.pathname);
    setResetToken(null);
  }

  useEffect(() => {
    const onExpired = () => {
      setExpired(true);
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

  if (resetToken !== null)
    return (
      <ResetPassword
        key={resetToken}
        token={resetToken}
        onDone={async (message) => {
          // Sign out here too, so the new password is what opens the account.
          await logout();
          setExpired(false);
          setUser(null);
          setResetMessage(message);
          setRequestNewLink(false);
          closeReset();
        }}
        onRequestNewLink={() => {
          setUser(null);
          setRequestNewLink(true);
          closeReset();
        }}
      />
    );
  if (user === undefined)
    return (
      <p role="status" style={{ display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, color: "var(--muted)" }}>
        Loading…
      </p>
    );
  if (!user)
    return (
      <AuthPage
        notice={expired ? "Your session expired. Log in again." : ""}
        success={resetMessage}
        startOnForgot={requestNewLink}
        onSignedIn={(signedIn) => {
          setResetMessage("");
          setRequestNewLink(false);
          setExpired(false);
          setUser(signedIn);
        }}
      />
    );
  return (
    <WorkspacePage
      user={user}
      onProfileUpdated={(updated) => setUser((current) => ({ ...current, ...updated }))}
      onLogout={() => logout().then(() => {
        setExpired(false);
        setUser(null);
      })}
    />
  );
}
