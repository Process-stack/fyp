import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import PDFDocument from "pdfkit";
import request from "supertest";
import { createApp } from "../app.js";
import { errorHandler } from "../middleware/errorHandler.js";
import { Analysis } from "../models/Analysis.js";
import { User } from "../models/User.js";
import { createAdvisory } from "../services/advisory/createAdvisory.js";
import { createAuthTokens } from "../services/auth/tokens.js";

process.env.JWT_ACCESS_SECRET = "test-access-secret-".padEnd(48, "a");
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-".padEnd(48, "r");

const userId = "64b000000000000000000001";
const { accessToken } = createAuthTokens({ id: userId, email: "avery@example.com", role: "user" });
const bearer = `Bearer ${accessToken}`;

function makeUser(details = {}) {
  return new User({
    _id: userId,
    firstName: "Avery",
    lastName: "Morgan",
    dob: new Date("1998-05-04"),
    address: "12 Main Street",
    email: "avery@example.com",
    passwordHash: "a-hash",
    ...details
  });
}

function handle(error) {
  const result = {};
  const res = {
    status(code) { result.status = code; return this; },
    json(body) { result.error = body.error; }
  };
  errorHandler(error, {}, res, () => {});
  return result;
}

test("a bad OpenAI key gives 502, not a 401 that would sign the user out", async (t) => {
  t.mock.method(console, "error", () => {});
  const provider = http.createServer((req, res) => {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Incorrect API key provided: sk-secret" } }));
  });
  await new Promise((resolve) => provider.listen(0, "127.0.0.1", resolve));
  const previous = { key: process.env.OPENAI_API_KEY, url: process.env.OPENAI_BASE_URL };
  process.env.OPENAI_API_KEY = "bad-key";
  process.env.OPENAI_BASE_URL = `http://127.0.0.1:${provider.address().port}`;
  t.after(() => {
    provider.close();
    if (previous.key === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previous.key;
    if (previous.url === undefined) delete process.env.OPENAI_BASE_URL;
    else process.env.OPENAI_BASE_URL = previous.url;
  });

  await assert.rejects(
    createAdvisory({
      resumeText: "text",
      jobDescription: "job",
      score: 50,
      pillars: {},
      keywords: { matched: [], missing: [] }
    }),
    (error) => error.status === 502 && !error.message.includes("sk-secret")
  );
});

test("our own 5xx messages reach the user but unexpected errors stay private", (t) => {
  t.mock.method(console, "error", () => {});
  const known = Object.assign(new Error("Could not send the verification email. Try again."), { status: 502 });
  assert.deepEqual(handle(known), { status: 502, error: known.message });
  const unexpected = handle(new Error("mongodb://user:password@host failed"));
  assert.equal(unexpected.status, 500);
  assert.doesNotMatch(unexpected.error, /password/);
});

test("file names with accents and other alphabets are kept", async (t) => {
  t.mock.method(User, "findById", async () => makeUser());
  t.mock.method(User, "updateOne", async () => ({ modifiedCount: 1 }));
  t.mock.method(Analysis, "create", async (data) => new Analysis(data));
  const pdf = await new Promise((resolve) => {
    const document = new PDFDocument();
    const chunks = [];
    document.on("data", (chunk) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.text("Jordan Lee. Product analyst with experience in Python, SQL and dashboards.");
    document.end();
  });
  const response = await request(createApp())
    .post("/api/analyses")
    .set("Authorization", bearer)
    .field("jobDescription", "We need an analyst with Python and SQL experience.")
    .attach("resume", pdf, "José रिज्युमे.pdf")
    .expect(201);
  assert.equal(response.body.analysis.filename, "José रिज्युमे.pdf");
});

test("an empty profile value clears the saved one", async (t) => {
  const user = makeUser({ profile: { phone: "9800000000", experienceLevel: "mid" } });
  t.mock.method(User, "findById", async () => user);
  t.mock.method(user, "save", async () => user.validate());
  const response = await request(createApp())
    .patch("/api/users/me/profile")
    .set("Authorization", bearer)
    .send({ experienceLevel: "" })
    .expect(200);
  assert.equal(response.body.user.profile.experienceLevel, undefined);
  assert.equal(response.body.user.profile.phone, "9800000000");
});
