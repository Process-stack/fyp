# Hands-On Review of Five Similar Systems — Notes & Screenshots

**Test date:** 23 December 2026
**Device & browser (same for all five systems):** macOS (Processs-MacBook-Air), Chromium via the OpenCode in-app browser
**Plan used:** **Free** for all five systems (no paid plan used)
**Fixed test inputs for all five systems:**
- Anonymised CV: `docs/testing/anonymised-cv.pdf` (text copy: `anonymised-cv.txt`) — fake name `Candidate A`, fake email `candidate.a@example.invalid`, fake phone `+000 000 0000`
- Job description: `docs/testing/job-description.txt` (Backend Software Engineer, IT)

All screenshots are in `docs/testing/screenshots/`; names, emails and phone numbers are redacted with `[REDACTED]`.

---

## Comparison table (check this against the screenshots)

| # | System | Plan | Date | Score run 1 | Score run 2 | Consistent? | Rating (1–5) | Screenshot |
|---|---|---|---|---|---|---|---|---|
| 1 | **Jobscan** | Free | 2026-12-23 | Not available | Not available | N/A — account required | **2** | `jobscan-signup-required.jpeg` |
| 2 | **Resume Worded** | Free | 2026-12-23 | **27 / 100** | **27 / 100** | Yes — "No change since last upload" | **4** | `resume-worded-score.jpeg`, `resume-worded-report.jpeg`, `resume-worded-consistency.jpeg` |
| 3 | **Rezi** | Free | 2026-12-23 | Not available | Not available | N/A — email code required | **2** | `rezi-signup-required.jpeg`, `rezi-email-confirmation.jpeg` |
| 4 | **Teal** | Free | 2026-12-23 | Not available | Not available | N/A — score behind extension / Teal+ | **3** | `teal-cv-imported.jpeg` |
| 5 | **LinkedIn** | Free | 2026-12-23 | Not available | Not available | N/A — login + Premium required | **1** | `linkedin-login-required.jpeg` |

---

## 1. Jobscan — Free

- **What I did:** Opened `jobscan.co`, used the free "Resume Scan Widget" on the homepage: pasted the anonymised CV text → **Continue** → pasted the job description → **Scan**.
- **What I liked:** Clear 3-step flow (Upload Resume → Add Job → View Results); accepts pasted text as well as PDF/DOCX; no account needed to start typing.
- **Any problem:** Clicking **Scan** immediately redirected to `app.jobscan.co/auth/signup` — the actual match report requires creating an account (email or LinkedIn/Google/Facebook). No match score, keyword list or feature table was reachable anonymously, so two runs were not possible.
- **Rating:** **2 / 5** (good entry flow, but core feature blocked at signup)

## 2. Resume Worded — Free

- **What I did:** Dropped `anonymised-cv.pdf` onto the homepage → confirmed the anonymised email → selected Mid-career → added our exact job description as a target under **Targeting** → opened the full report (**Core** and **Targeting** tabs) → re-uploaded the exact same PDF a second time.
- **What I liked:** Instant **27 / 100** based on 30+ recruiter/ATS checks; prioritised "What to fix" list with point gains (Readability 4/10 +4 pts, Quantify impact 0/10 +7 pts, Dates 0/10 +7 pts, Length & depth 1/10 +6 pts); "What's working" section (Buzzwords 10/10, Unnecessary sections 10/10, Repetition 10/10); explicit score history saying **"No change since last upload"**; accepts a pasted JD as a target.
- **Any problem:** The highest-impact improvements (AutoFix, Section rewrite, Wording/Impact rewrite) are **PRO**-locked; our JD target showed **"We couldn't finish checking this target"** even after clicking *Try again*, so no JD keyword score was produced; the 27/100 is a general resume-quality score rather than a CV-to-JD match score. Also penalised our short anonymised CV for having no dates and only 64 words.
- **Consistency (2 runs):** Run 1 = **27/100**, Run 2 = **27/100** — consistent.
- **Rating:** **4 / 5** (most transparent free report of the five, but key features paywalled)

## 3. Rezi — Free

- **What I did:** Clicked **Score resume** on `rezi.ai` → uploaded `anonymised-cv.pdf` → redirected to `app.rezi.ai/signup-resume` → entered the anonymised email and password → submitted.
- **What I liked:** Fast PDF upload and a simple signup screen; advertises free access with no credit card.
- **Any problem:** After signup it required a **6-digit email verification code**. Because the anonymised `.invalid` address cannot receive mail, the page showed `"email" must be a valid email` and the score could not be reached. Accessing Rezi's score requires a real, verifiable inbox.
- **Rating:** **2 / 5** (blocked at email verification with an anonymised address)

## 4. Teal — Free

- **What I did:** Opened **ATS Resume Checker** → **Scan your resume for free** → uploaded `anonymised-cv.pdf` → signed up with the anonymised email (no email verification required) → completed onboarding → CV was imported into the Teal resume builder.
- **What I liked:** No email verification barrier; parsed our CV into editable sections (Summary, Skills, Experience bullets, Education, Certifications); **Export PDF** available; free account works without a credit card.
- **Any problem:** The free web flow did **not** display a match/ATS score without completing further onboarding / using the Chrome extension / Teal+. The importer left `{Company Name}` and `{Job Title}` placeholders and dropped the contact block, showing weak parsing of our minimal anonymised CV. No two-run score comparison possible in this path.
- **Rating:** **3 / 5** (easy free signup and editor, but score/kw-match not exposed in the free web path)

## 5. LinkedIn — Free (Premium feature)

- **What I did:** Opened `linkedin.com` to check the free entry points and locate "How you match".
- **What I liked:** Clear public navigation to Jobs and Learning; widely recognised professional context.
- **Any problem:** **Login is required** before any feature. LinkedIn's **"How you match"** applies to a specific job posting, needs a logged-in LinkedIn profile, and is a **LinkedIn Premium** feature — it does not accept a PDF CV upload and was **not accessible on the free plan**. As instructed, no score or rating is invented for it.
- **Rating:** **1 / 5** for hands-on free evaluation (not accessible without login/Premium)

---

## Notes for the supervisor
- **Fairness of comparison:** all five systems were opened on the same device and browser, on the same date, using the same anonymised CV and the same job description, under free plans only.
- **Premium / account barriers:** Jobscan (signup), Rezi (email verification), Teal (extension/Teal+ for score) and LinkedIn (login + Premium) blocked full feature testing. This is recorded explicitly rather than guessed.
- **Our own system:** a working ResumeLens prototype exists (see `docs/Project_Workflow.md` and `docs/Auth_OTP_Authorization_Guide.md`). Per the brief, it is **not** included in the five-system table above — ask the supervisor whether they want it included in the demonstration.
