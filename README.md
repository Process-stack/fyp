# Explainable and Fair Resume Analysis

A MERN application for deterministic resume-to-job-description evaluation, with sentence-level evidence, ATS and formatting indicators, counterfactual name-masking audit, history, comparison, PDF reports, and an optional user-triggered AI advisory.

## Setup (macOS)

Requirements: Node.js 20.19 or newer, npm, and a MongoDB Atlas cluster.

1. Copy `server/.env.example` to `server/.env`. Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to different randomly generated secrets of at least 32 characters (for example, generate each with `openssl rand -base64 48`).
2. In MongoDB Atlas, create a database user and allow your client IP in Network Access. Replace the `MONGODB_URI` example in `server/.env` with your cluster connection string. URL-encode special characters in the database user's password.
3. From the project root, run `npm install`, then `npm run dev`.
4. Open [http://localhost:5173](http://localhost:5173). The API runs at [http://localhost:5001](http://localhost:5001).

On startup, the API prints its listening address and health-check URL, then reports whether the MongoDB Atlas connection succeeded. If the connection fails, check the `MONGODB_URI`, Atlas database user, and Network Access IP allowlist.

To production-build the frontend, run `npm run build`; start the API with `npm start`. The API serves JSON only; deploy the generated `client/dist` separately or configure a reverse proxy.

## What the score means

The overall score is the weighted mean of three deterministic 0–100 pillars: job-description relevance (TF-IDF-style term importance, BM25-style frequency saturation, and coverage), ATS/template signals, and document readability/formatting signals. Weights can be adjusted and are normalized to 100%. The result is a decision-support signal, not a hiring recommendation. Common job-advert words (for example "looking", "strong", "experience") are ignored so they do not count as keywords. Sentence evidence is derived from the uploaded text and matched job-description terms.

For IT roles, an external **Excel keyword dataset** (`dataset/it-keywords.xlsx`, sheet `IT_Keywords`) defines 100 skills across languages, frameworks, databases, cloud/DevOps, data/AI, and engineering practices. Columns are `ID`, `Category`, `Keyword` (canonical name), `Aliases` (semicolon-separated), and `Notes`. `server/services/scoring/itKeywords.js` loads this workbook at runtime and reloads it automatically when the file changes; set `IT_KEYWORDS_XLSX` in `server/.env` to use a different workbook. Aliases such as `js`, `nodejs`, `k8s`, or `postgres` map to a canonical skill name and are matched with word boundaries to avoid false positives (for example, `js` does not match `json`). The analysis response includes `keywords.it` with `jobKeywords`, `matched`, `missing`, and a `coverage` percentage, and these skills contribute a small share of the relevance pillar when IT terms are present. Non-IT job descriptions keep the generic relevance score.

The fairness tool performs a *within-resume name-masking sensitivity check*. It reports score invariance; it is not demographic parity, a causal fairness guarantee, or evidence that the system is fair across applicants. Names are masked heuristically, and no demographic attributes are inferred.

## Authentication

- `POST /api/auth/register` — JSON fields `firstName`, `lastName`, `dob`, `address`, `email`, `password`, and `confirmPassword`; creates an unverified `user` account and emails a 6-digit OTP. The 201 response includes `isVerified: false`, for example `{ "email": "avery@example.com", "isVerified": false, "message": "..." }`. Login is blocked until the OTP is confirmed. Passwords need at least 8 characters with a lowercase letter, an uppercase letter, a number and a special character; the server enforces this as well as the form.
- `POST /api/auth/verify-otp` — JSON `{ "email": "...", "otp": "123456" }`; marks the account verified and returns `{ "verified": true, "isVerified": true, "email": "..." }`.
- `POST /api/auth/resend-otp` — JSON `{ "email": "..." }`; sends a fresh OTP for an unverified account with a 20-second cooldown and rate limiting, returning `{ "email": "...", "isVerified": false, "message": "..." }`.
- `POST /api/auth/login` — JSON `{ "email": "...", "password": "..." }`.
- `POST /api/auth/forgot-password` — JSON `{ "email": "..." }`; emails a 6-digit code that works once, expires in 10 minutes and allows 5 tries (at most one email a minute). The response is the same whether or not the account exists.
- `POST /api/auth/reset-password` — JSON `{ "email": "...", "otp": "123456", "password": "...", "confirmPassword": "..." }`; saves the new password and stops other devices from renewing their session. An access token issued earlier still works until it expires (one day at most).
- `POST /api/auth/refresh` — rotates the refresh token and issues a new access token.
- `POST /api/auth/logout` — revokes the current refresh token and clears auth cookies.
- `GET /api/auth/me` — returns the signed-in user's profile.

The access JWT expires after one day; the refresh JWT expires after seven days and is rotated on refresh. Both JWTs include the user's ID, email, and role and are stored in HttpOnly cookies. Registration, login, and refresh responses also include the access token in the JSON body for clients that use Bearer authentication. Send it as `Authorization: Bearer <accessToken>` on protected requests. The refresh token remains in its HttpOnly cookie. Clients making cross-origin cookie requests must send credentials. Cookies use `Secure` in production and `SameSite=Lax`.

Passwords are bcrypt-hashed before storage; password hashes and refresh-token hashes are excluded from normal user queries. Registration always assigns the `user` role. Set independent, random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values before using authentication.

Registration OTPs expire after 3 minutes (180 seconds) by default and are stored only as a hash. Set `OTP_TTL_SECONDS` in `server/.env` to change the lifetime. When a code expires, `POST /api/auth/resend-otp` issues a new one (20-second cooldown), and the OTP screen shows a **Resend verification code** button.

## Free use and plans

| Who | Analysis | PDF download |
|---|---|---|
| Guest | First one open, later ones locked | Needs login |
| Account without a plan | One open (a guest analysis uses it up), later ones locked | One |
| Account with a plan, admin, super admin | No limit | No limit |

- The server decides what is locked. A locked analysis is sent with only its ID, file name and date, plus `locked: true`. Report, fairness, advisory and compare requests on it return `402`.
- A guest is remembered by a random ID in an HttpOnly cookie. Login moves the guest's analyses into the account.
- Guest analyses are deleted after 24 hours unless they move into an account. MongoDB does this with a TTL index, which can take about a minute longer.
- Guests can make 5 analyses a day from one IP address. Known limit: clearing cookies makes a new guest until that number is reached. The count is kept in memory, so restarting the API resets it. Behind a proxy, set Express `trust proxy` so that visitors do not share one address.
- **Payment is a demo.** No real money is taken and no card details are asked for or stored.
- Limits, plan names and prices are in `server/config/plans.js`.

## Privacy and safety

A guest's analysis can be opened only with the cookie of the browser that made it. History, comparison, reports and advisory require a signed-in user, and each saved analysis is visible only to the account that created it. Analyses saved before ownership was added have no owner and are not listed for anyone. Do not upload real applicants' resumes without consent, a retention/deletion policy, and a privacy/security review. Extracted resume text and analysis results are stored in MongoDB so history, fairness checks, and advisory remain available. Uploaded files are processed in memory and are not written to `server/uploads`.

The advisory is disabled unless `OPENAI_API_KEY` is configured and the user explicitly requests it. That action sends the saved resume text and job description to the configured OpenAI API; do not enable it for sensitive data without appropriate consent and governance. Its output is non-authoritative and does not change deterministic scores.

## API overview

- `GET /api/health` — service/database status
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me` — registration and cookie-based authentication
- `POST /api/analyses` — multipart `resume` + `jobDescription`; optional JSON `weights`; works with or without login
- `GET /api/plans` — plans and the demo payment notice
- `GET /api/plans/subscription` — free uses left and the active plan
- `POST /api/plans/subscription` — JSON `{ "planId": "monthly" }`; starts a plan with the demo payment
- `GET /api/analyses` and `GET /api/analyses/:id` — persisted history and details
- `DELETE /api/analyses/:id` — remove an analysis
- `POST /api/analyses/:id/fairness` — compute name-masking sensitivity audit
- `POST /api/analyses/:id/advisory` — request optional advisory
- `GET /api/analyses/:id/report` — download a PDF report
- `POST /api/analyses/compare` — JSON `{ "ids": ["...", "..."] }`, with two analysis IDs

## Postman

Import `postman/ResumeLens.postman_collection.json` into Postman. Set the `baseUrl` collection variable to the API address (`http://localhost:5001` locally). The **Register** request shows `isVerified: false` in its 201 example response; after running **Verify OTP** with the emailed code, the account is verified and **Login** succeeds. Every request has tests, so the Collection Runner shows pass or fail; choose a CV file in **Create Analysis** and the three other upload requests first. Run the folders from top to bottom with a new account and no localhost cookies. Successful login/refresh responses expose an `accessToken` that the other requests send automatically via the `accessToken` collection variable.

`npm test` runs server tests; `npm run build` validates the frontend.
