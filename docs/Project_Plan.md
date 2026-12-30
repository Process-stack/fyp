# ResumeLens delivery plan

Follows the sprint plan in the project proposal (28 December 2026 to 30 May 2027). Each sprint is two weeks and each week has three tasks: one backend, one frontend, and one for testing, research or the report. If a week is short, the third task moves first. Much of the core is already built, so the early weeks close gaps against the proposal's acceptance criteria.

## Rules

- Backend: JavaScript (`.js`). Frontend: TypeScript React (`.tsx`, `.ts`).
- One commit per task: `feat(backend): week N - ...` or `feat(frontend): week N - ...` (`fix`, `test` or `docs` where that fits better).
- Commit on the day the work is done. No backdating.
- Before every push: `npm test` and `npm run build` pass, and no `.env`, lock files or university documents are staged.

## Before week 1

- [x] Backend: IT keywords loaded from `dataset/it-keywords.xlsx` (commit the dataset too)
- [x] Frontend: UI restyle

## Schedule

| Week (Monday) | Sprint | Backend | Frontend | Test, research or report |
|---|---|---|---|---|
| 1 (28 Dec) | 0 Foundation | Require login on analysis routes; users own their analyses | Handle expired sessions; check logged-in screens | Fix faults in keyword matching, sign-up and Postman (done 30 Dec) |
| 2 (4 Jan) | 0 | Forgot and reset password | Forgot and reset password screens | Upgrade Mongoose to 9 (security advisories) and retest |
| 3 (11 Jan) | 1 Ingestion | Parse resume text into structured sections | Show parsed sections | Tests with varied CV files: split words, two columns, DOCX tables |
| 4 (18 Jan) | 1 | Scanned, damaged and locked file handling with tests | Clear upload errors and progress | Ask the supervisor to confirm the scope and how AI use is declared |
| 5 (25 Jan) | 2 Keywords | Keyword priority values and BM25 tests | Missing keywords ranked by priority | Start the dataset: collect the first 10 CV and job pairs |
| 6 (1 Feb) | 2 | Keyword density metric | Keyword density view | Write the implementation section for ingestion and keywords |
| 7 (8 Feb) | 3 ATS and spacing | ATS checklist with pass or fail per rule | ATS checklist view | Ask a recruitment practitioner to verify the labels |
| 8 (15 Feb) | 3 | PDF layout analysis: margins, columns, fonts | Layout findings | Dataset: pairs 11 to 20 |
| 9 (22 Feb) | 4 Weights | Re-score a saved analysis with new weights | Re-score from the sliders | Measure how weight changes affect ranking (objective 5) |
| 10 (1 Mar) | 4 | Save each user's default weights | Save and reset default weights | Write the implementation section for scoring and weights |
| 11 (8 Mar) | 5 Explainability | Return the rule behind every point | "Why this score" breakdown | Prepare a short user trust questionnaire (research question 3) |
| 12 (15 Mar) | 5 | Deterministic feedback rules | Feedback cards | Dataset: pairs 21 to 30 |
| 13 (22 Mar) | 6 History, PDF, compare | Differences per pillar and per metric | Comparison dashboard with differences | Black-box test cases for history, PDF and comparison |
| 14 (29 Mar) | 6 | PDF report with all sections | History search and dates | Check PDF report symbols and long text |
| 15 (5 Apr) | 7 AI and fairness | Anonymise text before the AI advisory | Consent step and advisory panel | Practitioner verifies the 30 labels |
| 16 (12 Apr) | 7 | Attribute neutralisation and group parity | Admin fairness audit view | Write the fairness method and its limits |
| 17 (19 Apr) | 8 Evaluation | Pure-LLM baseline; log latency and cost | Benchmark page | Run the pure-LLM baseline on all 30 pairs |
| 18 (26 Apr) | 8 | Kendall's tau and 5-run variance scripts | Results charts and data export | Internal defence demo; run the questionnaire |
| 19 (3 May) | 9 Report | White-box tests | Black-box test fixes | Write the results chapter |
| 20 (10 May) | 9 | Deploy the API | Deploy the web app | Write the discussion and conclusion |
| 21 (17 May) | 10 Defence | Demo data | Accessibility and demo fixes | Poster and slides |
| 22 (24 May) | 10 | Final fixes and release tag | Final fixes | Rehearse the demo; final report check |

## Progress

- [x] Week 1 backend: login required, analyses belong to their owner
- [x] Week 1 frontend: expired sessions return to login
- [x] Week 1 fixes: keyword matching, unverified login, password rules, Postman

## Proposal objectives and where they are met

| Objective | Weeks |
|---|---|
| 1. Deterministic scoring schema | 5 to 9 |
| 2. MERN app with extraction and parsing | 1 to 4 |
| 3. Optional AI advisory | 15 |
| 4. Fairness audit | 16 |
| 5. Weight tuning and its effect | 9, 10 |
| 6. History and PDF export | 13, 14 |
| 7. Comparison dashboard | 13 |
| 8. 30 labelled pairs, verified | 5, 7, 8, 12, 15 |
| 9. Hybrid against pure-LLM evaluation | 17, 18 |
| 10. Black-box and white-box testing | every week, 19 |

## Notes for the report

- Report: record why the build differs from the proposal (libraries, data model, files not stored).
- Check every reference in the proposal against its source before reusing it.
