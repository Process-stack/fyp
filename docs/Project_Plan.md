# ResumeLens delivery plan

All work finishes by 1 May 2027. The plan keeps the order of the proposal's sprint plan but fits its 22 weeks (to 30 May) into 18, by joining the smaller tasks. May is kept free for corrections and the final defence. Each week has three tasks: one backend, one frontend, and one for testing, research or the report. If a week is short, the third task moves first.

Each week runs Monday to Sunday. Its code is built, tested and pushed on the Friday shown in the schedule.

## Rules

- Backend: JavaScript (`.js`). Frontend: TypeScript React (`.tsx`, `.ts`).
- One commit per task: `feat(backend): week N - ...` or `feat(frontend): week N - ...` (`fix`, `test` or `docs` where that fits better).
- Commit on the day the work is done. No backdating.
- Before every push: `npm test` and `npm run build` pass, and no `.env`, lock files or university documents are staged.

## Before week 1

- [x] Backend: IT keywords loaded from `dataset/it-keywords.xlsx` (commit the dataset too)
- [x] Frontend: UI restyle

## Schedule

| Week (Friday) | Focus | Backend | Frontend | Test, research or report |
|---|---|---|---|---|
| 1 (1 Jan) | Foundation | Require login on analysis routes; users own their analyses | Handle expired sessions; check logged-in screens | Fix faults in keyword matching, sign-up and Postman (done 30 Dec) |
| 2 (8 Jan) | Foundation | Forgot and reset password | Forgot and reset password screens | Upgrade Mongoose to 9 (security advisories) and retest |
| 3 (15 Jan) | Ingestion | Parse resume text into structured sections | Show parsed sections | Tests with varied CV files; ask the supervisor to confirm scope and how AI use is declared |
| 4 (22 Jan) | Ingestion | Scanned, damaged and locked file handling with tests | Clear upload errors and progress | Dataset: collect CV and job pairs 1 to 10; ask a recruitment practitioner to help |
| 5 (29 Jan) | Keywords | Keyword priority values, density metric and BM25 tests | Missing keywords ranked by priority; density view | Write the implementation section for ingestion and keywords |
| 6 (5 Feb) | ATS | ATS checklist with pass or fail per rule | ATS checklist view | Dataset: pairs 11 to 20 |
| 7 (12 Feb) | Spacing | PDF layout analysis: margins, columns, fonts | Layout findings | Dataset: pairs 21 to 30 |
| 8 (19 Feb) | Weights | Re-score a saved analysis; save default weights | Re-score from the sliders; save and reset defaults | Measure how weight changes affect ranking (objective 5) |
| 9 (26 Feb) | Explainability | Return the rule behind every point | "Why this score" breakdown | Write the implementation section for scoring and weights |
| 10 (5 Mar) | Explainability | Deterministic feedback rules | Feedback cards | Prepare a short user trust questionnaire (research question 3) |
| 11 (12 Mar) | Comparison | Differences per pillar and per metric | Comparison dashboard with differences | Practitioner verifies the 30 labels |
| 12 (19 Mar) | History and PDF | PDF report with all sections | History search and dates | Black-box test cases for history, PDF and comparison |
| 13 (26 Mar) | Optional AI | Anonymise text before the AI advisory | Consent step and advisory panel | Run the questionnaire |
| 14 (2 Apr) | Fairness | Attribute neutralisation and group parity | Admin fairness audit view | Write the fairness method and its limits |
| 15 (9 Apr) | Evaluation | Pure-LLM baseline; log latency and cost | Benchmark page | Run the pure-LLM baseline on all 30 pairs |
| 16 (16 Apr) | Evaluation | Kendall's tau and 5-run variance scripts | Results charts and data export | Write the results chapter |
| 17 (23 Apr) | Testing and release | White-box tests; deploy the API | Black-box test fixes; deploy the web app | Write the discussion and conclusion |
| 18 (30 Apr) | Defence | Demo data, final fixes and release tag | Accessibility and final fixes | Poster, slides, demo rehearsal and final report check |

## Progress

- [x] Week 1 backend: login required, analyses belong to their owner
- [x] Week 1 frontend: expired sessions return to login
- [x] Week 1 fixes: keyword matching, unverified login, password rules, Postman
- [x] Week 2 backend: forgot and reset password (done early, 31 Dec)
- [x] Week 2 frontend: forgot and reset password screens (done early, 31 Dec)
- [x] Week 2 update: Mongoose 9, all earlier features retested (done early, 31 Dec)

## Proposal objectives and where they are met

| Objective | Weeks |
|---|---|
| 1. Deterministic scoring schema | 5 to 8 |
| 2. MERN app with extraction and parsing | 1 to 4 |
| 3. Optional AI advisory | 13 |
| 4. Fairness audit | 14 |
| 5. Weight tuning and its effect | 8 |
| 6. History and PDF export | 12 |
| 7. Comparison dashboard | 11 |
| 8. 30 labelled pairs, verified | 4, 6, 7, 11 |
| 9. Hybrid against pure-LLM evaluation | 15, 16 |
| 10. Black-box and white-box testing | every week, 12, 17 |

## Notes for the report

- Password reset uses an emailed 6-digit code, not the link in the proposal wireframes. Update those two wireframes ("Send reset link" and "Invalid reset link") and explain the change.
- Report: record why the build differs from the proposal (libraries, data model, files not stored).
- Check every reference in the proposal against its source before reusing it.
