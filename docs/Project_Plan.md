# ResumeLens delivery plan

Follows the sprint plan in the project proposal (28 December 2026 to 30 May 2027). Each sprint is two weeks; each week has one backend and one frontend task. Much of the core is already built, so the early weeks close gaps against the proposal's acceptance criteria.

## Rules

- Backend: JavaScript (`.js`). Frontend: TypeScript React (`.tsx`, `.ts`).
- One commit per task: `feat(backend): week N - ...` or `feat(frontend): week N - ...` (`fix`, `test` or `docs` where that fits better).
- Commit on the day the work is done. No backdating.
- Before every push: `npm test` and `npm run build` pass, and no `.env`, lock files or university documents are staged.

## Before week 1

- [x] Backend: IT keywords loaded from `dataset/it-keywords.xlsx` (commit the dataset too)
- [x] Frontend: UI restyle

## Schedule

| Week (Monday) | Sprint | Backend | Frontend |
|---|---|---|---|
| 1 (28 Dec) | 0 Foundation | Require login on analysis routes; users own their analyses | Handle expired sessions; check logged-in screens |
| 2 (4 Jan) | 0 | Forgot and reset password | Forgot and reset password screens |
| 3 (11 Jan) | 1 Ingestion | Parse resume text into structured sections | Show parsed sections |
| 4 (18 Jan) | 1 | Scanned, damaged and locked file handling with tests | Clear upload errors and progress |
| 5 (25 Jan) | 2 Keywords | Keyword priority values and BM25 tests | Missing keywords ranked by priority |
| 6 (1 Feb) | 2 | Keyword density metric | Keyword density view |
| 7 (8 Feb) | 3 ATS and spacing | ATS checklist with pass or fail per rule | ATS checklist view |
| 8 (15 Feb) | 3 | PDF layout analysis: margins, columns, fonts | Layout findings |
| 9 (22 Feb) | 4 Weights | Re-score a saved analysis with new weights | Re-score from the sliders |
| 10 (1 Mar) | 4 | Save each user's default weights | Save and reset default weights |
| 11 (8 Mar) | 5 Explainability | Return the rule behind every point | "Why this score" breakdown |
| 12 (15 Mar) | 5 | Deterministic feedback rules | Feedback cards |
| 13 (22 Mar) | 6 History, PDF, compare | Differences per pillar and per metric | Comparison dashboard with differences |
| 14 (29 Mar) | 6 | PDF report with all sections | History search and dates |
| 15 (5 Apr) | 7 AI and fairness | Anonymise text before the AI advisory | Consent step and advisory panel |
| 16 (12 Apr) | 7 | Attribute neutralisation and group parity | Admin fairness audit view |
| 17 (19 Apr) | 8 Evaluation | Pure-LLM baseline; log latency and cost | Benchmark page |
| 18 (26 Apr) | 8 | Kendall's tau and 5-run variance scripts | Results charts and data export |
| 19 (3 May) | 9 Report | White-box tests | Black-box test fixes |
| 20 (10 May) | 9 | Deploy the API | Deploy the web app |
| 21 (17 May) | 10 Defence | Demo data | Accessibility and demo fixes |
| 22 (24 May) | 10 | Final fixes and release tag | Final fixes |

## Work that is not code

- By 22 February: ask a recruitment practitioner to verify the labels (proposal objective 8).
- By 18 April: 30 resume and job description pairs, labelled and verified.
- Report: record why the build differs from the proposal (libraries, data model, files not stored).
- Check every reference in the proposal against its source before reusing it.
