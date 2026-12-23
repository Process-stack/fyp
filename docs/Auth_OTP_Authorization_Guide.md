# Authentication, OTP & Authorization — Code Walkthrough

**Project:** Explainable and Fair Resume Analysis: A Hybrid Deterministic-AI Web Application for ATS-Optimised CV Evaluation
**Stack:** React + TypeScript frontend · Node.js + Express backend · MongoDB

## The three ideas in one line

| Concept | Question it answers | Plain explanation |
|---|---|---|
| **OTP** | Do you own this email? | Prove email ownership before the account is allowed to log in. |
| **Authentication** | Who are you? | Prove your password, then receive signed JWT passes. |
| **Authorization** | What may you do? | Check your database role before allowing an action. |

## End-to-end flow

```mermaid
flowchart TD
  A["POST /api/auth/register"] --> B["Generate 6-digit OTP<br/>Save SHA-256 hash + 3-min expiry<br/>isVerified = false"]
  B --> C["Email code via SMTP"]
  C --> D["POST /api/auth/verify-otp<br/>Check expiry + compare hash"]
  D -->|valid| E["isVerified = true<br/>Clear OTP hash"]
  D -->|expired| M["POST /api/auth/resend-otp<br/>20s cooldown + rate limit"]
  M --> C
  E --> F["POST /api/auth/login<br/>bcrypt.compare + isVerified check"]
  F --> G["Issue access JWT (1d) + refresh JWT (7d)<br/>HttpOnly cookies + accessToken in body"]
  G --> H["authenticate middleware<br/>Bearer header or cookie → req.auth"]
  H --> I["requireRole middleware<br/>Read role from MongoDB → req.user"]
  I --> J{"Role allowed?"}
  J -->|Yes| K["Controller + permission matrix"]
  J -->|No| L["403 Forbidden"]
```

---

## A. OTP (Email verification)

**Files:** `server/services/auth/otp.js`, `server/controllers/Registration/Registeration.js`, `VerifyOtp.js`, `ResendOtp.js`, `server/models/User.js`, `client/src/pages/OtpPage.tsx`

1. **Register** validates all fields, rejects duplicate emails, and generates 6 random digits using `crypto.randomInt`.
2. The **plain OTP is never stored**. Only `otpHash = sha256(otp)`, `otpExpiresAt` (now + `OTP_TTL_SECONDS`, default **180 s / 3 minutes**), and `otpSentAt` are saved on `User`.
3. `sendOtpEmail()` sends the code through Nodemailer using SMTP credentials from `server/.env`.
4. Response: `{ email, isVerified: false, message }` — the `isVerified` flag shows the account is pending verification.
5. **Verify OTP** checks the 6-digit format, finds the user, checks expiry, and compares hashes with `crypto.timingSafeEqual`. On success it sets `isVerified: true` and clears `otpHash` / `otpExpiresAt`, returning `{ verified: true, isVerified: true, email }`.
6. **Resend OTP** enforces a 20-second cooldown (`otpSentAt`) plus a rate limiter. It sends the email **before** replacing the stored hash, so a delivery failure cannot invalidate a working code.
7. **Login rejects unverified accounts** with `403 "Verify your email before logging in."`

## B. Authentication (Login and tokens)

**Files:** `server/controllers/Login/Login.js`, `server/services/auth/tokens.js`, `cookies.js`, `server/middleware/authenticate.js`

1. Login compares the submitted password against `passwordHash` with `bcrypt.compare` (bcrypt cost 12), then checks `isVerified`.
2. `createAuthTokens()` signs two JWTs with **two different ≥32-character secrets**:
   - **access token** — expires in 1 day
   - **refresh token** — expires in 7 days
3. Both are set as **HttpOnly cookies** (`SameSite=Lax`, `Secure` in production). The access token is *also* returned in the JSON body so clients like Postman can send `Authorization: Bearer <accessToken>`; the refresh token never leaves the cookie.
4. Only the **SHA-256 hash** of the refresh token is stored in MongoDB (`refreshTokenHash`). `/api/auth/refresh` rotates it; `/api/auth/logout` clears it and revokes the stored hash.
5. `authenticate` extracts the Bearer token or `accessToken` cookie, calls `verifyAuthToken()` (signature, expiry, `tokenType`, claims), and attaches `req.auth`.

## C. Authorization (Roles and permissions)

**Files:** `server/middleware/requireRole.js`, `server/routes/userRoutes.js`, `server/controllers/userController.js`, `server/models/User.js`

1. `requireRole(...roles)` runs **after** `authenticate`.
2. It reads the user **from MongoDB** (`User.findById(req.auth.sub)`), **not from the JWT** — so a role change takes effect immediately on the next request.
3. If `roles.includes(user.role)` is false → `403`; otherwise `req.user` is set.
4. Four roles: `user` (job seeker), `employee`, `admin`, `super_admin`. New registrations are always `user`; staff roles are granted by promotion.
5. `userController.js` enforces three permission matrices:

| Matrix | `employee` | `admin` | `super_admin` |
|---|---|---|---|
| `VIEWABLE` | `user` | `user`, `employee` | all roles |
| `MANAGEABLE` | — | `user`, `employee` | `user`, `employee`, `admin` |
| `SELF_EDITABLE` | `workEmail`, `phone` | `workEmail`, `phone` | `workEmail`, `phone` |

   (`user` self-edits `phone`, `currentJobTitle`, `experienceLevel`, `targetJobTitle`, `skills`.) A user can never change their own role; role changes also clear `refreshTokenHash` so the user must sign in again.

6. Frontend (`WorkspacePage.tsx`, `AdminPanel.tsx`): the **"User management"** sidebar item and role controls appear only for staff roles.

## Security highlights to mention

- Passwords bcrypt-hashed; OTPs and refresh tokens stored only as SHA-256 hashes.
- Generic login error (`"Email or password is incorrect."`) — no hint whether email or password was wrong.
- Rate limiters on register / OTP / login and a 20-second OTP resend cooldown.
- HttpOnly cookies prevent JavaScript access to tokens.
- Database-backed role checks prevent stale JWT privileges.

## 5-minute live demonstration

| # | Request / action | What it proves |
|---|---|---|
| 1 | `POST /api/auth/register` (fresh email) | `isVerified: false`; `otpHash` is a hash in DB |
| 2 | `POST /api/auth/login` with that email | `403` — unverified cannot log in |
| 3 | `POST /api/auth/verify-otp` within 3 min | `isVerified: true`; OTP hash cleared |
| 4 | `POST /api/auth/login` again | `200`, `accessToken`, `user.isVerified: true`, HttpOnly cookies |
| 5 | `GET /api/auth/me` with Bearer token | `authenticate` middleware |
| 6 | `GET /api/users` with that token | `403` — authorization blocks a normal `user` |
| 7 | Login as `jane@example.com` (`super_admin`) → `GET /api/users`, `PATCH /:id/role` | Admin can view and promote; self-change → `403` |
| 8 | Browser login as `user` vs `super_admin` | "User management" appears only for staff |
