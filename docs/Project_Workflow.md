# Project Concept & End-to-End Workflow

**Project:** Explainable and Fair Resume Analysis: A Hybrid Deterministic-AI Web Application for ATS-Optimised CV Evaluation

## Core concept in one sentence
Instead of a black-box LLM that gives an unexplained, inconsistent score, this system uses a **deterministic scoring core** (same CV + same job description = exact same score every time), adds **sentence-level explanation** and a **fairness check**, and keeps the **LLM strictly optional and non-authoritative** for narrative advice only.

## System workflow

```mermaid
flowchart TD
  subgraph AUTH["1. Identity & Access"]
    R["Register (name, DOB, address, email, password)"] --> O["6-digit OTP emailed<br/>SHA-256 hash stored<br/>valid 3 minutes<br/>isVerified = false"]
    O --> V["Verify OTP / Resend OTP"]
    V --> L["Login: bcrypt check + isVerified check"]
    L --> T["JWT access (1d) + refresh (7d)<br/>HttpOnly cookies + Bearer token"]
    T --> M["authenticate → requireRole<br/>role read from MongoDB"]
  end

  subgraph UPLOAD["2. Input"]
    U["Upload CV (PDF / DOCX, ≤10 MB)<br/>+ paste Job Description<br/>+ tune 3 pillar weights"]
  end

  subgraph CORE["3. Deterministic Scoring Core"]
    X["Text extraction<br/>pdfjs-dist / mammoth + page count"] --> W["Normalize weights to 100%<br/>defaults 50 / 30 / 20"]
    W --> P1["Pillar 1: Job relevance<br/>TF-IDF importance + BM25 saturation<br/>+ ~110 IT skill keywords"]
    W --> P2["Pillar 2: ATS structure<br/>sections, email, phone, links, bullets"]
    W --> P3["Pillar 3: Formatting<br/>line length, spacing, artefacts, pages"]
    P1 --> S["Weighted 0–100 score"]
    P2 --> S
    P3 --> S
  end

  subgraph EXPLAIN["4. Explainability & Tools"]
    S --> E["Matched / missing terms<br/>IT skills found / missing<br/>sentence-level evidence"]
    E --> H["Auto-save to MongoDB history"]
    H --> C["Compare two analyses"]
    H --> PDF["Download PDF report"]
    H --> F["Fairness audit:<br/>mask name → re-score → parity index"]
    H --> AI["Optional user-triggered AI advisory<br/>(non-authoritative, never changes score)"]
  end

  M --> U
  U --> X
```

## Step-by-step explanation

1. **Account & verification.** A user registers with personal details; the server generates a 6-digit OTP, stores only its SHA-256 hash with a 3-minute expiry, and emails it. Login is blocked (`403`) until `isVerified` becomes `true`. An expired code can be resent.
2. **Authentication & authorization.** Login verifies the bcrypt password hash and issues an access JWT (1 day) plus a refresh JWT (7 days) in HttpOnly cookies. Every protected request passes through `authenticate` (token check) and, for staff routes, `requireRole` (reads the role from MongoDB, so role changes apply immediately).
3. **Input.** The user uploads a PDF/DOCX resume, pastes a job description, and optionally adjusts the weights of the three pillars with sliders.
4. **Ingestion.** `multer` handles the file in memory (never written to disk); `pdfjs-dist` or `mammoth` extracts plain text and the PDF page count.
5. **Deterministic scoring (three pillars).**
   - **Job relevance:** stop-word-filtered terms, TF-IDF-style importance, BM25-style frequency saturation, coverage, plus a curated IT keyword dictionary (~110 skills with aliases) whose coverage contributes a bounded share of relevance.
   - **ATS structure:** standard section headings, contact signals, bullet ratio, extraction warnings.
   - **Formatting:** average line length, very long lines, blank-line ratio, unusual characters, page count.
   - Weights are normalized to 100% and combined into one 0–100 score. No randomness, no LLM in this path.
6. **Explainability.** The result returns matched/missing keywords, IT skills found/missing with a coverage percentage, and resume sentences annotated with the job terms that triggered them.
7. **History & outputs.** Every analysis is auto-saved in MongoDB. Users can view history, compare two analyses side-by-side, and export a PDF report.
8. **Fairness audit.** A heuristic name-masking layer re-scores the same resume and reports the score difference / parity index — a *within-resume sensitivity check*, explicitly not demographic parity or proof of fairness.
9. **Optional AI advisory.** Only when `OPENAI_API_KEY` is configured and the user explicitly clicks the button, the deterministic results and text are sent to OpenAI for writing suggestions. Clearly labelled non-authoritative; it never alters the score.

## Research workflow (proposal evaluation layer)
The project's academic contribution is to compare this hybrid pipeline against a **pure-LLM baseline** on a ground-truth dataset of 30 human-annotated resume–JD pairs, measuring:
- **Consistency** — score variance across 5 repeated runs
- **Validity** — Kendall's τ against human labels
- **Explainability** — sentence-level trace coverage
- **Fairness** — parity index
- **Latency & cost**

*Status: the web application core is implemented; the ground-truth dataset and comparative evaluation harness are the remaining research tasks.*

## Design principle
> Deterministic core = trustworthy, reproducible score.
> AI layer = optional narrative help only.
> Fairness layer = transparency about sensitivity, not a guarantee of fairness.
