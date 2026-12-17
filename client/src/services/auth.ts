export type User = { id: string; firstName: string; lastName: string; email: string; role: string };

async function send(path: string, body?: object) {
  const response = await fetch(`/api/auth/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `Request failed (${response.status}).`);
  return data;
}

export async function login(email: string, password: string): Promise<User> {
  return (await send("login", { email, password })).user;
}

export type RegistrationResult = { email: string; message: string };

export async function register(details: Record<string, string>): Promise<RegistrationResult> {
  return send("register", details);
}

export async function verifyOtp(
  email: string,
  otp: string,
): Promise<{ verified: boolean; email: string }> {
  return send("verify-otp", { email, otp });
}

// The access cookie lasts a day, so fall back to the 7-day refresh cookie.
export async function restoreSession(): Promise<User | null> {
  try {
    return (await send("me")).user;
  } catch {
    try {
      return (await send("refresh", {})).user;
    } catch {
      return null;
    }
  }
}

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST" });
}