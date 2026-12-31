// Mirrors getPasswordError in client/src/services/passwordRules.ts. The server check is
// the one that counts, because requests can skip the web forms.
export function passwordError(password) {
  const problems = [];
  if (password.length < 8) problems.push("at least 8 characters");
  if (!/[a-z]/.test(password)) problems.push("a lowercase letter");
  if (!/[A-Z]/.test(password)) problems.push("an uppercase letter");
  if (!/\d/.test(password)) problems.push("a number");
  if (!/[^A-Za-z0-9]/.test(password)) problems.push("a special character");
  if (Buffer.byteLength(password, "utf8") > 72) problems.push("no more than 72 bytes");
  return problems.length ? `Password must contain ${problems.join(", ")}.` : "";
}
