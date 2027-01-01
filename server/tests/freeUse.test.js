import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import PDFDocument from "pdfkit";
import request from "supertest";
import { createApp } from "../app.js";
import { Analysis } from "../models/Analysis.js";
import { Guest } from "../models/Guest.js";
import { User } from "../models/User.js";
import { createAuthTokens } from "../services/auth/tokens.js";
import { scoreResumeWithPages } from "../services/scoring/scoreResume.js";

process.env.JWT_ACCESS_SECRET = "test-access-secret-".padEnd(48, "a");
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-".padEnd(48, "r");

const userId = "64b000000000000000000001";
const analysisId = "64b000000000000000000002";
const guestId = "a".repeat(64);
const guestCookie = `guestId=${guestId}`;
const jobDescription = "We need an analyst with Python and SQL experience for our data team.";
const resumeText = "Jordan Lee. Product analyst with experience in Python, SQL and dashboard development.";
const day = 24 * 60 * 60 * 1000;

const { accessToken } = createAuthTokens({ id: userId, email: "avery@example.com", role: "user" });
const bearer = `Bearer ${accessToken}`;

function createPdf() {
  return new Promise((resolve) => {
    const document = new PDFDocument();
    const chunks = [];
    document.on("data", (chunk) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.text(resumeText);
    document.end();
  });
}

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

function makeAnalysis(details = {}) {
  return new Analysis({
    _id: analysisId,
    owner: userId,
    filename: "cv.pdf",
    jobDescription,
    resumeText,
    createdAt: new Date(),
    ...scoreResumeWithPages(resumeText, jobDescription, undefined, 1),
    ...details
  });
}

const activePlan = { plan: "monthly", startedAt: new Date(), expiresAt: new Date(Date.now() + day) };
const endedPlan = { plan: "monthly", startedAt: new Date(0), expiresAt: new Date(Date.now() - day) };

// Stands in for the database: one user, and whether a free use is still left.
function mockAccount(t, user, freeUseLeft) {
  t.mock.method(User, "findById", async () => user);
  return t.mock.method(User, "updateOne", async () => ({ modifiedCount: freeUseLeft ? 1 : 0 }));
}

function mockCreate(t) {
  return t.mock.method(Analysis, "create", async (data) =>
    new Analysis({ ...data, createdAt: new Date() })
  );
}

async function upload(headers) {
  return request(createApp())
    .post("/api/analyses")
    .set(headers)
    .field("jobDescription", jobDescription)
    .attach("resume", await createPdf(), "cv.pdf");
}

function assertNoDetails(analysis) {
  assert.deepEqual(Object.keys(analysis).sort(), ["_id", "createdAt", "filename", "locked"].sort());
  assert.equal(analysis.locked, true);
}

test("a guest's first analysis is open, remembered by cookie and deleted after 24 hours", async (t) => {
  t.mock.method(Guest, "findOneAndUpdate", async () => null);
  const create = mockCreate(t);
  const response = await upload({});

  assert.equal(response.status, 201);
  assert.equal(response.body.analysis.locked, false);
  assert.equal(typeof response.body.analysis.score, "number");
  assert.equal("guestId" in response.body.analysis, false);
  assert.match(response.headers["set-cookie"][0], /^guestId=[a-f0-9]{64};.*HttpOnly/);

  const saved = create.mock.calls[0].arguments[0];
  assert.equal(saved.owner, undefined);
  assert.ok(Math.abs(saved.expiresAt - Date.now() - day) < 5000);
});

test("a guest's second analysis is locked and its details are not sent", async (t) => {
  const count = t.mock.method(Guest, "findOneAndUpdate", async () => ({ analyses: 1 }));
  mockCreate(t);
  const response = await upload({ Cookie: guestCookie });

  assert.equal(response.status, 201);
  assertNoDetails(response.body.analysis);
  assert.deepEqual(count.mock.calls[0].arguments[0], { _id: guestId });
});

test("a guest can read only their own analysis and cannot download it", async (t) => {
  const find = t.mock.method(Analysis, "findOne", async () => null);
  const app = createApp();
  await request(app).get(`/api/analyses/${analysisId}`).expect(401);
  await request(app).get(`/api/analyses/${analysisId}`).set("Cookie", guestCookie).expect(404);
  assert.deepEqual(find.mock.calls[0].arguments[0], { _id: analysisId, guestId });
  await request(app).get(`/api/analyses/${analysisId}/report`).set("Cookie", guestCookie).expect(401);
});

test("an expired login is refused instead of being treated as a guest", async (t) => {
  const create = mockCreate(t);
  const response = await upload({ Cookie: "refreshToken=old" });
  assert.equal(response.status, 401);
  assert.equal(create.mock.callCount(), 0);
});

test("a bad file does not cost a free use", async (t) => {
  const uses = mockAccount(t, makeUser(), true);
  await request(createApp())
    .post("/api/analyses")
    .set("Authorization", bearer)
    .field("jobDescription", jobDescription)
    .attach("resume", Buffer.from("not a PDF"), "cv.pdf")
    .expect(400);
  assert.equal(uses.mock.callCount(), 0);
});

test("an account gets one open analysis, then locked ones", async (t) => {
  const uses = mockAccount(t, makeUser(), true);
  const create = mockCreate(t);
  const first = await upload({ Authorization: bearer });
  assert.equal(first.body.analysis.locked, false);
  assert.equal(create.mock.calls[0].arguments[0].expiresAt, undefined);

  uses.mock.mockImplementation(async () => ({ modifiedCount: 0 }));
  const second = await upload({ Authorization: bearer });
  assert.equal(second.status, 201);
  assertNoDetails(second.body.analysis);
});

test("subscribers and admins have no limits and use up nothing", async (t) => {
  const staffProfile = { employeeId: "E1", department: "IT", phone: "1" };
  for (const details of [{ subscription: activePlan }, { role: "admin", staffProfile }]) {
    const uses = mockAccount(t, makeUser(details), false);
    mockCreate(t);
    t.mock.method(Analysis, "findOne", async () => makeAnalysis({ locked: true }));
    const created = await upload({ Authorization: bearer });
    assert.equal(created.body.analysis.locked, false);

    const app = createApp();
    const opened = await request(app).get(`/api/analyses/${analysisId}`).set("Authorization", bearer);
    assert.equal(typeof opened.body.analysis.score, "number");
    await request(app).get(`/api/analyses/${analysisId}/report`).set("Authorization", bearer).expect(200);
    assert.equal(uses.mock.callCount(), 0);
  }
});

test("a locked analysis stays closed on every route, also after a plan ends", async (t) => {
  for (const details of [{}, { subscription: endedPlan }]) {
    mockAccount(t, makeUser(details), true);
    const locked = makeAnalysis({ locked: true });
    const withSelect = { select: async () => locked, then: (resolve) => resolve(locked) };
    t.mock.method(Analysis, "findOne", () => withSelect);
    const other = makeAnalysis({ _id: "64b000000000000000000003" });
    t.mock.method(Analysis, "find", () => ({ select: async () => [locked, other] }));
    const app = createApp();
    const url = `/api/analyses/${analysisId}`;

    const result = await request(app).get(url).set("Authorization", bearer).expect(200);
    assertNoDetails(result.body.analysis);
    await request(app).get(`${url}/report`).set("Authorization", bearer).expect(402);
    await request(app).post(`${url}/fairness`).set("Authorization", bearer).expect(402);
    await request(app).post(`${url}/advisory`).set("Authorization", bearer).expect(402);
    await request(app)
      .post("/api/analyses/compare")
      .set("Authorization", bearer)
      .send({ ids: [analysisId, other.id] })
      .expect(402);
  }
});

test("locked analyses in the history list have no score", async (t) => {
  mockAccount(t, makeUser(), false);
  const list = [makeAnalysis({ locked: true }), makeAnalysis()];
  const query = { sort: () => query, limit: () => query, select: async () => list };
  t.mock.method(Analysis, "find", () => query);
  const response = await request(createApp()).get("/api/analyses").set("Authorization", bearer).expect(200);
  assertNoDetails(response.body.analyses[0]);
  assert.equal(typeof response.body.analyses[1].score, "number");
});

test("the first download is free and the next one needs a plan", async (t) => {
  const uses = mockAccount(t, makeUser(), true);
  t.mock.method(Analysis, "findOne", async () => makeAnalysis());
  const app = createApp();
  const url = `/api/analyses/${analysisId}/report`;
  const first = await request(app).get(url).set("Authorization", bearer).expect(200);
  assert.equal(first.headers["content-type"], "application/pdf");
  assert.deepEqual(uses.mock.calls[0].arguments[1], { $inc: { "usage.downloads": 1 } });

  uses.mock.mockImplementation(async () => ({ modifiedCount: 0 }));
  const second = await request(app).get(url).set("Authorization", bearer).expect(402);
  assert.match(second.body.error, /free download/);
});

test("login moves the guest's analysis into the account and stops its deletion", async (t) => {
  for (const [freeUseLeft, locked] of [[true, false], [false, true]]) {
    const user = makeUser({ passwordHash: await bcrypt.hash("N3w-passw0rd!", 4) });
    t.mock.method(user, "save", async () => user);
    t.mock.method(User, "findOne", () => ({ select: async () => user }));
    mockAccount(t, user, freeUseLeft);
    const found = { select: () => found, sort: async () => [makeAnalysis({ owner: undefined, guestId })] };
    t.mock.method(Analysis, "find", () => found);
    const move = t.mock.method(Analysis, "updateOne", async () => ({}));

    await request(createApp())
      .post("/api/auth/login")
      .set("Cookie", guestCookie)
      .send({ email: user.email, password: "N3w-passw0rd!" })
      .expect(200);

    const change = move.mock.calls[0].arguments[1];
    assert.equal(change.$set.owner.toString(), userId);
    assert.equal(change.$set.locked, locked);
    assert.deepEqual(change.$unset, { guestId: 1, expiresAt: 1 });
  }
});

test("plans are public and say that the payment is a demo", async () => {
  const response = await request(createApp()).get("/api/plans").expect(200);
  assert.equal(response.body.demo, true);
  assert.match(response.body.notice, /No real money/);
  assert.ok(response.body.plans.length > 0);
});

test("the demo payment starts a plan once and saves no card details", async (t) => {
  const user = makeUser();
  mockAccount(t, user, false);
  t.mock.method(user, "save", async () => user);
  const app = createApp();
  const pay = (body) =>
    request(app).post("/api/plans/subscription").set("Authorization", bearer).send(body);

  await request(app).post("/api/plans/subscription").send({ planId: "monthly" }).expect(401);
  await pay({ planId: "free-forever" }).expect(400);
  const response = await pay({ planId: "monthly", cardNumber: "ignored" }).expect(201);
  assert.equal(response.body.access.unlimited, true);
  assert.equal(response.body.access.plan, "monthly");
  assert.deepEqual(Object.keys(user.subscription.toObject()).sort(), ["expiresAt", "plan", "startedAt"]);
  await pay({ planId: "yearly" }).expect(409);
});

test("one IP address can make only a few guest analyses a day", async (t) => {
  t.mock.method(Guest, "findOneAndUpdate", async () => null);
  mockCreate(t);
  let response;
  for (let count = 0; count < 6; count += 1) response = await upload({});
  assert.equal(response.status, 429);
  assert.match(response.body.error, /Guest analysis limit/);
});
