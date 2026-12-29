import { useEffect, useState } from "react";
import AuthPage from "./pages/AuthPage";
import WorkspacePage from "./pages/WorkspacePage";
import { logout, restoreSession, SESSION_EXPIRED, type User } from "./services/auth";

// Run once: StrictMode repeats effects, and two refresh calls would clash.
const sessionCheck = restoreSession();

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  const [expired, setExpired] = useState(false);

  useEffect(() => {
    sessionCheck.then(setUser);
  }, []);

  useEffect(() => {
    const onExpired = () => {
      setExpired(true);
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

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
        onSignedIn={(signedIn) => {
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
