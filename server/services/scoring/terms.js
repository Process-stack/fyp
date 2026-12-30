const STOP_WORDS = new Set(
  `a an and are as at be been being by can could did do does for from had has have he her here him his how i if in into is it its may me might more most my no not of on or our out over she should so than that the their them then there these they this those through to under up us was we were what when where which who will with would you your`.split(
    " "
  )
);
// Words that appear in almost every job advert and say nothing about the role.
const JOB_ADVERT_WORDS = new Set(
  `candidate candidates e.g etc i.e experience experienced hiring ideal including join looking must need needed needs plus preferred required requirements responsibilities role seeking strong using`.split(
    " "
  )
);
const SHORT_TECH_TERMS = new Set(["ai", "ml", "qa", "ux", "ui", "bi", "c#", "c++"]);

export function contentTerms(value) {
  const tokens = value.toLowerCase().match(/[a-z][a-z0-9+#.-]*/g) || [];
  return tokens
    // "docker." at the end of a sentence is the same term as "docker".
    .map((token) => token.replace(/[.-]+$/, ""))
    .filter(
      (term) =>
        !STOP_WORDS.has(term) &&
        !JOB_ADVERT_WORDS.has(term) &&
        (term.length > 2 || SHORT_TECH_TERMS.has(term))
    );
}

// Splits on line breaks and on punctuation followed by a space, so terms such
// as "Node.js" stay whole.
export function splitSentences(value) {
  return value
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}
