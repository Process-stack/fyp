import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import XLSX from "xlsx";

// The IT keyword vocabulary is maintained as an external Excel dataset, not in
// application code. Edit dataset/it-keywords.xlsx (sheet "IT_Keywords") to add
// or update skills; set IT_KEYWORDS_XLSX to point at another workbook.
const moduleDir = path.dirname(fileURLToPath(import.meta.url));
export const DATASET_PATH =
  process.env.IT_KEYWORDS_XLSX ||
  path.resolve(moduleDir, "../../../dataset/it-keywords.xlsx");

const SHEET_NAME = "IT_Keywords";

let cache = null;
let cachedMtime = 0;

export function loadItKeywords(datasetPath = DATASET_PATH) {
  if (!fs.existsSync(datasetPath)) {
    throw new Error(
      `IT keywords dataset not found at ${datasetPath}. Set IT_KEYWORDS_XLSX or restore dataset/it-keywords.xlsx.`
    );
  }

  const workbook = XLSX.readFile(datasetPath);
  const sheet = workbook.Sheets[SHEET_NAME] || workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) throw new Error("IT keywords workbook contains no sheets.");

  const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  const keywords = rows
    .map((row, index) => {
      const name = String(row.Keyword ?? "").trim();
      const category = String(row.Category ?? "").trim();
      const aliases = String(row.Aliases ?? "")
        .split(/[;,|]/)
        .map((alias) => alias.trim().toLowerCase())
        .filter(Boolean);
      if (!name || !aliases.length) return null;
      return {
        id: String(row.ID ?? `IT-${index + 1}`).trim(),
        category,
        name,
        aliases
      };
    })
    .filter(Boolean);

  if (!keywords.length) {
    throw new Error("IT keywords dataset contains no valid Keyword/Aliases rows.");
  }
  return keywords;
}

export function getItKeywords() {
  // Reload when the Excel file is edited, so dataset changes apply without a restart.
  const mtime = fs.statSync(DATASET_PATH).mtimeMs;
  if (!cache || mtime !== cachedMtime) {
    cache = loadItKeywords();
    cachedMtime = mtime;
  }
  return cache;
}

function normalize(value) {
  if (typeof value !== "string") return "";
  return ` ${value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#./-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

function containsAlias(normalizedText, alias, originalText) {
  // "go" is also an everyday verb, so only the capitalised language name counts.
  if (alias === "go") {
    return /(^|[^A-Za-z0-9])(Go|GO)(?![A-Za-z0-9])(?!\s+to\b)/.test(originalText);
  }
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Boundaries stop short aliases from matching inside longer words
  // (e.g. "js" in "json", "go" in "google", "java" in "javascript").
  // Longer names may be plural ("REST APIs").
  const plural = alias.length > 3 ? "s?" : "";
  return new RegExp(`(^|[^a-z0-9])${escaped}${plural}(?![a-z0-9])`).test(normalizedText);
}

export function findItKeywords(text) {
  const normalized = normalize(text);
  const original = typeof text === "string" ? text : "";
  return getItKeywords()
    .filter((keyword) =>
      keyword.aliases.some((alias) => containsAlias(normalized, alias, original))
    )
    .map((keyword) => keyword.name);
}

export function itKeywordMatch(resumeText, jobDescription) {
  const jobKeywords = findItKeywords(jobDescription);
  const resumeKeywords = new Set(findItKeywords(resumeText));
  const matched = jobKeywords.filter((name) => resumeKeywords.has(name));
  const missing = jobKeywords.filter((name) => !resumeKeywords.has(name));
  const coverage = jobKeywords.length
    ? Math.round((matched.length / jobKeywords.length) * 100)
    : null;

  return {
    jobKeywords,
    matched,
    missing,
    matchedCount: matched.length,
    missingCount: missing.length,
    coverage
  };
}
