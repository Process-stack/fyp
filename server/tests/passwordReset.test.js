import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../app.js";
import { User } from "../models/User.js";

const email = "avery@example.com";
const otp = "123456";
const strong = "N3w-passw0rd!";
const goodReset = { email, otp, password: strong, confirmPassword: strong };

function useMailSettings(t) {
  const names = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"];
  const previous = names.map((name) => process.env[name]);
  names.forEach((name) => { process.env[name] = "test"; });
  t.after(() => names.forEach((name, index) => {
    if (previous[index] === undefined) delete process.env[name];
    else process.env[name] = previous[index];
  }));
}

// Stands in for the two database steps: count the try, then save the password.
function mockDatabase(t, user) {
  return t.mock.method(User, "findOneAndUpdate", (filter) =>
    filter._id ? Promise.resolve(user) : { select: async () => user }
  );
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

test("bad input is refused before it uses up a try", async (t) => {
  const database = mockDatabase(t, null);
  const app = createApp();
  const cases = [
    [{ ...goodReset, email: { $ne: null } }, /valid email/],
    [{ ...goodReset, otp: "12" }, /6-digit code/],
    [{ ...goodReset, password: "weak", confirmPassword: "weak" }, /^Password must contain/],
    [{ ...goodReset, confirmPassword: "Different-1" }, /do not match/]
  ];
  for (const [body, expected] of cases) {
    const response = await request(app).post("/api/auth/reset-password").send(body).expect(400);
    assert.match(response.body.error, expected);
  }
  assert.equal(database.mock.callCount(), 0);
});

test("a wrong code is counted and does not change the password", async (t) => {
  const database = mockDatabase(t, { _id: "1", resetOtpHash: await bcrypt.hash("654321", 4) });
  await request(createApp()).post("/api/auth/reset-password").send(goodReset).expect(400);

  assert.equal(database.mock.callCount(), 1);
  const [filter, update] = database.mock.calls[0].arguments;
  assert.deepEqual(filter.resetOtpAttempts, { $lt: 5 });
  assert.ok(filter.resetOtpExpiresAt.$gt instanceof Date);
  assert.deepEqual(update, { $inc: { resetOtpAttempts: 1 } });
});

test("the right code saves the new password, clears the code and ends sessions", async (t) => {
  const database = mockDatabase(t, { _id: "1", resetOtpHash: await bcrypt.hash(otp, 4) });
  await request(createApp()).post("/api/auth/reset-password").send(goodReset).expect(200);

  const { $set } = database.mock.calls[1].arguments[1];
  assert.equal(await bcrypt.compare(strong, $set.passwordHash), true);
  assert.equal($set.resetOtpHash, null);
  assert.equal($set.refreshTokenHash, null);
});
