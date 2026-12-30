import test from "node:test";
import assert from "node:assert/strict";
import {
  maskCandidateName,
  normalizeWeights,
  scoreResumeWithPages
} from "../services/scoring/scoreResume.js";
import { createNameMaskAudit } from "../services/fairness/nameMaskAudit.js";
import { findItKeywords, itKeywordMatch, loadItKeywords } from "../services/scoring/itKeywords.js";
import { contentTerms } from "../services/scoring/terms.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import XLSX from "xlsx";

const resumeText = `Alex Morgan
alex.morgan@example.com | +1 555 123 4567 | linkedin.com/in/alexmorgan
SUMMARY
Product analyst with experience using SQL, Python, data analysis, and dashboard development.
EXPERIENCE
Built Python dashboards for business reporting and improved data analysis workflows.
EDUCATION
Bachelor of Science in Information Systems.`;
const jobDescription =
  "We need an analyst with Python, SQL, data analysis, dashboard development, and communication skills.";

test("normalizes supplied scoring weights to exactly 100 percent", () => {
  assert.deepEqual(normalizeWeights({ relevance: 20, ats: 10, formatting: 10 }), {
    relevance: 50,
    ats: 25,
    formatting: 25
  });
  const normalized = Object.values(normalizeWeights({ relevance: 1, ats: 1, formatting: 1 }));
  assert.equal(Math.round(normalized.reduce((sum, value) => sum + value, 0) * 10) / 10, 100);
});

test("rejects weights that cannot produce a meaningful total", () => {
  assert.throws(() => normalizeWeights({ relevance: 0, ats: 0, formatting: 0 }), {
    message: "At least one score weight must be greater than zero."
  });
  assert.throws(() => normalizeWeights({ relevance: -1 }), /from 0 to 100/);
  assert.throws(() => normalizeWeights(null), /JSON object/);
});

test("returns bounded weighted pillar scores and sentence-level term evidence", () => {
  const result = scoreResumeWithPages(
    resumeText,
    jobDescription,
    { relevance: 70, ats: 20, formatting: 10 },
    2
  );
  assert.equal(Object.values(result.weights).reduce((sum, value) => sum + value, 0), 100);
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.ok(Object.values(result.pillars).every((score) => score >= 0 && score <= 100));
  assert.ok(result.keywords.matched.includes("python"));
  assert.ok(result.explanations.some((item) => item.matchedTerms.includes("python")));
  assert.equal(result.metrics.formatting.pageCount, 2);
});

test("IT keywords are read from the Excel dataset", () => {
  const keywords = loadItKeywords();
  assert.ok(keywords.length >= 100);
  assert.ok(keywords.some((item) => item.name === "Python" && item.aliases.includes("python")));

  // A different workbook can be supplied via loadItKeywords / IT_KEYWORDS_XLSX.
  const temp = path.join(os.tmpdir(), `resumelens-keywords-${Date.now()}.xlsx`);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet([
      { ID: "T-001", Category: "Test", Keyword: "Kubernetes", Aliases: "k8s; kube" }
    ]),
    "IT_Keywords"
  );
  XLSX.writeFile(workbook, temp);
  try {
    const custom = loadItKeywords(temp);
    assert.equal(custom.length, 1);
    assert.equal(custom[0].name, "Kubernetes");
    assert.deepEqual(custom[0].aliases, ["k8s", "kube"]);
  } finally {
    fs.unlinkSync(temp);
  }
});

test("detects IT skills from aliases without matching inside longer words", () => {
  const found = findItKeywords(
    "We use JavaScript, React, Node.js, PostgreSQL and Docker. JSON and Google are unrelated."
  );
  assert.ok(found.includes("JavaScript"));
  assert.ok(found.includes("React"));
  assert.ok(found.includes("Node.js"));
  assert.ok(found.includes("PostgreSQL"));
  assert.ok(found.includes("Docker"));
  assert.ok(!found.includes("Java"));
  assert.ok(!found.includes("Go"));
  assert.ok(!found.includes("SQL"));
});

test("reports IT keywords found and missing against the job description", () => {
  const cv = "Built REST API services with Python, Django and PostgreSQL. Used Docker.";
  const job = "Need Python, Django, PostgreSQL, Kubernetes and GraphQL experience.";
  const match = itKeywordMatch(cv, job);
  assert.deepEqual(match.jobKeywords, ["Python", "Django", "PostgreSQL", "Kubernetes", "GraphQL"]);
  assert.deepEqual(match.matched, ["Python", "Django", "PostgreSQL"]);
  assert.deepEqual(match.missing, ["Kubernetes", "GraphQL"]);
  assert.equal(match.coverage, 60);

  const result = scoreResumeWithPages(cv, job, undefined, 1);
  assert.ok(result.keywords.it);
  assert.equal(result.keywords.it.coverage, 60);
  assert.ok(result.pillars.relevance >= 0 && result.pillars.relevance <= 100);
});

test("masks a likely name line but leaves section headings intact", () => {
  const masked = maskCandidateName(resumeText);
  assert.equal(masked.masked, true);
  assert.match(masked.text, /^\[NAME MASKED\]/);
  assert.deepEqual(maskCandidateName("EXPERIENCE\nBuilt systems").masked, false);
});

test("reports name-mask sensitivity without labeling it demographic parity", () => {
  const result = scoreResumeWithPages(resumeText, jobDescription, undefined, 1);
  const audit = createNameMaskAudit(
    resumeText,
    jobDescription,
    result.weights,
    1,
    result.score
  );
  assert.equal(audit.masked, true);
  assert.equal(audit.parityIndex, 100 - audit.absoluteDifference);
  assert.match(audit.interpretation, /not demographic parity/);
});

test("a term at the end of a sentence matches the same term elsewhere", () => {
  assert.deepEqual(contentTerms("Knows Docker. Uses Node.js, C++ and C#."), [
    "knows",
    "docker",
    "uses",
    "node.js",
    "c++",
    "c#"
  ]);

  const job = "Build services with Docker. Work with PostgreSQL. Good teamwork.";
  const commas = scoreResumeWithPages("Skills include Docker, PostgreSQL, teamwork, services", job, undefined, 1);
  const stops = scoreResumeWithPages("Skills include Docker. PostgreSQL. teamwork. services", job, undefined, 1);
  assert.equal(commas.pillars.relevance, stops.pillars.relevance);
  for (const term of ["docker", "postgresql", "teamwork"]) {
    assert.ok(commas.keywords.matched.includes(term), term);
  }
});

test("job-advert filler words are not treated as keywords", () => {
  assert.deepEqual(contentTerms("We are looking for strong candidates. Must have Python experience."), [
    "python"
  ]);
});

test("IT keywords accept plurals and ignore the verb go", () => {
  assert.deepEqual(findItKeywords("Built REST APIs."), ["REST API"]);
  assert.deepEqual(findItKeywords("Ready to go the extra mile. Go to market plans."), []);
  assert.deepEqual(findItKeywords("Services written in Go and Python."), ["Python", "Go"]);
});

test("name masking skips a document title and covers every mention", () => {
  const masked = maskCandidateName(
    "CURRICULUM VITAE\nAlex Morgan\nReferences for Alex Morgan are available. ALEX MORGAN"
  );
  assert.equal(masked.masked, true);
  assert.match(masked.text, /^CURRICULUM VITAE\n\[NAME MASKED\]/);
  assert.doesNotMatch(masked.text, /alex morgan/i);
});
