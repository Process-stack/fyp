export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isVerified: boolean;
};

// Carries the HTTP status so the UI can react to a bad credential attempt
// without having to guess from the message text.
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function send(path: string, body?: object) {
  const response = await fetch(`/api/auth/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error ?? `Request failed (${response.status}).`, response.status);
  }
  return data;
}

export async function login(email: string, password: string): Promise<User> {
  return (await send("login", { email, password })).user;
}

export type RegistrationResult = { email: string; isVerified: boolean; message: string };

export async function register(details: Record<string, string>): Promise<RegistrationResult> {
  return send("register", details);
}

export async function verifyOtp(
  email: string,
  otp: string,
): Promise<{ verified: boolean; isVerified: boolean; email: string }> {
  return send("verify-otp", { email, otp });
}

export async function resendOtp(
  email: string,
): Promise<{ email: string; isVerified: boolean; message: string }> {
  return send("resend-otp", { email });
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  return send("forgot-password", { email });
}

export async function resetPassword(
  email: string,
  otp: string,
  password: string,
  confirmPassword: string,
): Promise<{ message: string }> {
  return send("reset-password", { email, otp, password, confirmPassword });
}

export const SESSION_EXPIRED = "session-expired";

let refreshing: Promise<boolean> | null = null;

// The server rotates the refresh token on each use, so requests that fail at
// the same time must share one refresh call.
export function refreshSession(): Promise<boolean> {
  refreshing ??= send("refresh", {})
    .then(() => true, () => false)
    .finally(() => { refreshing = null; });
  return refreshing;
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
  // Leave the workspace even if the server cannot be reached.
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
}