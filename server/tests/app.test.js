import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../app.js";
import { Analysis } from "../models/Analysis.js";
import { createAuthTokens } from "../services/auth/tokens.js";

process.env.JWT_ACCESS_SECRET = "test-access-secret-".padEnd(48, "a");
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-".padEnd(48, "r");

const userId = "64b000000000000000000001";
const { accessToken } = createAuthTokens({ id: userId, email: "avery@example.com", role: "user" });
const bearer = `Bearer ${accessToken}`;

test("health endpoint reports database readiness without exposing configuration", async () => {
  const response = await request(createApp()).get("/api/health").expect(200);
  assert.deepEqual(response.body, { status: "ok", database: "disconnected" });
});

test("unknown API paths return a JSON 404", async () => {
  const response = await request(createApp()).get("/api/not-a-route").expect(404);
  assert.deepEqual(response.body, { error: "Endpoint was not found." });
});

test("registration validates password confirmation before account creation", async () => {
  const response = await request(createApp())
    .post("/api/auth/register")
    .send({
      firstName: "Avery",
      lastName: "Morgan",
      dob: "1998-05-04",
      address: "12 Main Street",
      email: "avery@example.com",
      password: "A-secure-passw0rd",
      confirmPassword: "different-password"
    })
    .expect(400);
  assert.equal(response.body.error, "Password and confirm password do not match.");
});

test("registration rejects a weak password even when the signup form is bypassed", async () => {
  const response = await request(createApp())
    .post("/api/auth/register")
    .send({
      firstName: "Avery",
      lastName: "Morgan",
      dob: "1998-05-04",
      address: "12 Main Street",
      email: "avery@example.com",
      password: "password",
      confirmPassword: "password"
    })
    .expect(400);
  assert.equal(
    response.body.error,
    "Password must contain an uppercase letter, a number, a special character."
  );
});

test("analysis responses never include the extracted CV text", () => {
  const analysis = new Analysis({ filename: "cv.pdf", resumeText: "private CV text" });
  assert.equal(analysis.resumeText, "private CV text");
  assert.equal("resumeText" in JSON.parse(JSON.stringify(analysis)), false);
});

test("resend OTP validates the email before issuing a new code", async () => {
  const response = await request(createApp())
    .post("/api/auth/resend-otp")
    .send({ email: "not-an-email" })
    .expect(400);
  assert.equal(response.body.error, "Enter a valid email address.");
});

test("login rejects requests without credentials", async () => {
  const response = await request(createApp())
    .post("/api/auth/login")
    .send({ email: "avery@example.com" })
    .expect(400);
  assert.equal(response.body.error, "Email and password are required.");
});

test("authenticated profile endpoint requires an access cookie", async () => {
  const response = await request(createApp()).get("/api/auth/me").expect(401);
  assert.equal(response.body.error, "Authentication is required.");
});

test("logout clears both auth cookies without requiring a valid session", async () => {
  const response = await request(createApp()).post("/api/auth/logout").expect(204);
  assert.equal(response.headers["set-cookie"].length, 2);
  assert.match(response.headers["set-cookie"][0], /HttpOnly/);
  assert.match(response.headers["set-cookie"][1], /HttpOnly/);
});

test("user schema defaults new accounts to the user role", async () => {
  const { User } = await import("../models/User.js");
  const user = new User({
    firstName: "Avery",
    lastName: "Morgan",
    dob: new Date("1998-05-04"),
    address: "12 Main Street",
    email: "avery@example.com",
    passwordHash: "a-hash"
  });
  assert.equal(user.role, "user");
  assert.equal(User.schema.path("passwordHash").options.select, false);
});

test("comparison requires exactly two valid analysis IDs", async () => {
  const response = await request(createApp())
    .post("/api/analyses/compare")
    .set("Authorization", bearer)
    .send({ ids: ["invalid"] })
    .expect(400);
  assert.equal(response.body.error, "Provide exactly two valid analysis IDs.");
});

test("resume upload rejects unsupported extensions before analysis", async () => {
  const response = await request(createApp())
    .post("/api/analyses")
    .set("Authorization", bearer)
    .field("jobDescription", "A sufficiently long job description to validate the request.")
    .attach("resume", Buffer.from("not a supported file"), "resume.txt")
    .expect(415);
  assert.equal(response.body.error, "Only PDF and DOCX resumes are supported.");
});

test("analysis routes require a signed-in user", async () => {
  const app = createApp();
  const id = "64b000000000000000000002";
  const calls = [
    ["get", "/api/analyses"],
    ["post", "/api/analyses"],
    ["post", "/api/analyses/compare"],
    ["get", `/api/analyses/${id}`],
    ["delete", `/api/analyses/${id}`],
    ["get", `/api/analyses/${id}/report`],
    ["post", `/api/analyses/${id}/fairness`],
    ["post", `/api/analyses/${id}/advisory`]
  ];
  for (const [method, url] of calls) {
    await request(app)[method](url).expect(401);
  }
});

test("another user's analysis cannot be read or deleted", async (t) => {
  const id = "64b000000000000000000002";
  const filters = [];
  const notFound = async (filter) => {
    filters.push(filter);
    return null;
  };
  t.mock.method(Analysis, "findOne", notFound);
  t.mock.method(Analysis, "findOneAndDelete", notFound);
  const app = createApp();

  await request(app).get(`/api/analyses/${id}`).set("Authorization", bearer).expect(404);
  await request(app).delete(`/api/analyses/${id}`).set("Authorization", bearer).expect(404);

  assert.deepEqual(filters, [
    { _id: id, owner: userId },
    { _id: id, owner: userId }
  ]);
});
