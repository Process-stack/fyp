import { useEffect, useState } from "react";
import AuthPage from "./pages/AuthPage";
import WorkspacePage from "./pages/WorkspacePage";
import { logout, restoreSession, type User } from "./services/auth";

// Run once: StrictMode repeats effects, and two refresh calls would clash.
const sessionCheck = restoreSession();

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    sessionCheck.then(setUser);
  }, []);

  if (user === undefined)
    return (
      <p role="status" style={{ display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, color: "var(--muted)" }}>
        Loading…
      </p>
    );
  if (!user) return <AuthPage onSignedIn={setUser} />;
  return (
    <WorkspacePage
      user={user}
      onProfileUpdated={(updated) => setUser((current) => ({ ...current, ...updated }))}
      onLogout={() => logout().then(() => setUser(null))}
    />
  );
}
