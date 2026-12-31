import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../app.js";
import { User } from "../models/User.js";
import { buildResetLink, hashResetToken } from "../services/auth/passwordReset.js";

const token = "a".repeat(64);
const strong = "N3w-passw0rd!";

function useMailSettings(t) {
  const names = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"];
  const previous = names.map((name) => process.env[name]);
  names.forEach((name) => { process.env[name] = "test"; });
  t.after(() => names.forEach((name, index) => {
    if (previous[index] === undefined) delete process.env[name];
    else process.env[name] = previous[index];
  }));
}

test("forgot password gives the same kind of answer when no account exists", async (t) => {
  useMailSettings(t);
  t.mock.method(User, "findOneAndUpdate", async () => null);
  const response = await request(createApp())
    .post("/api/auth/forgot-password")
    .send({ email: "nobody@example.com" })
    .expect(200);
  assert.match(response.body.message, /^If an account uses this email/);
});

test("forgot password rejects an invalid email", async () => {
  await request(createApp()).post("/api/auth/forgot-password").send({ email: "nope" }).expect(400);
});

test("reset password rejects malformed tokens, weak and mismatched passwords", async (t) => {
  const update = t.mock.method(User, "findOneAndUpdate", async () => null);
  const app = createApp();
  const send = (body) => request(app).post("/api/auth/reset-password").send(body).expect(400);

  let response = await send({ token: { $ne: null }, password: strong, confirmPassword: strong });
  assert.equal(response.body.error, "This reset link is invalid or has expired.");
  response = await send({ token, password: "weak", confirmPassword: "weak" });
  assert.match(response.body.error, /^Password must contain/);
  response = await send({ token, password: strong, confirmPassword: "Different-1" });
  assert.equal(response.body.error, "Password and confirm password do not match.");
  assert.equal(update.mock.callCount(), 0);
});

test("reset password looks up the hashed token, checks expiry and ends sessions", async (t) => {
  const update = t.mock.method(User, "findOneAndUpdate", async () => ({ id: "1" }));
  await request(createApp())
    .post("/api/auth/reset-password")
    .send({ token, password: strong, confirmPassword: strong })
    .expect(200);

  const [filter, { $set }] = update.mock.calls[0].arguments;
  assert.equal(filter.resetTokenHash, hashResetToken(token));
  assert.ok(filter.resetExpiresAt.$gt instanceof Date);
  assert.equal(await bcrypt.compare(strong, $set.passwordHash), true);
  assert.equal($set.resetTokenHash, null);
  assert.equal($set.refreshTokenHash, null);
});

test("reset links keep the token after the # so servers never receive it", () => {
  assert.equal(new URL(buildResetLink(token)).hash, `#reset-password=${token}`);
});
