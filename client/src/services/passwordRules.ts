// Mirrors server/services/auth/passwordRules.js.
export function getPasswordError(password: string) {
  const problems: string[] = [];
  if (password.length < 8) problems.push("at least 8 characters");
  if (!/[a-z]/.test(password)) problems.push("a lowercase letter");
  if (!/[A-Z]/.test(password)) problems.push("an uppercase letter");
  if (!/\d/.test(password)) problems.push("a number");
  if (!/[^A-Za-z0-9]/.test(password)) problems.push("a special character");
  if (new TextEncoder().encode(password).length > 72) problems.push("no more than 72 bytes");
  return problems.length ? `Password must contain ${problems.join(", ")}.` : "";
}
