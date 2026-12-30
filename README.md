# CV-Pulse

**Score your CV. Apply in one click.**

CV-Pulse is a full-stack, Gmail-style job application workspace built for Pakistani freshers and experienced tech job seekers. Users sign in with Google, upload their PDF or DOCX CV, receive a hybrid deterministic + AI readiness score (`1–100`), improve weak areas with **Fix My CV** (generating a clean single-column ATS PDF & DOCX), browse a moderated directory of HR contacts, generate CV-grounded cover letters, and send applications directly from their own Gmail inbox with their CV attached.

> **Live Demo:** [https://cv-pulse-online.vercel.app](https://cv-pulse-online.vercel.app)

---

## Problem Statement

Fresh graduates and developers in Pakistan often send the same generic CV to dozens of software houses without knowing why they never hear back:
- Missing target-role keywords or buried Final-Year Project (FYP) links.
- Unclear CGPA/marks presentation or weak ATS formatting.
- Copy-pasted cover letters that sound robotic or invent claims not on the CV.
- Applying from third-party forms where replies get lost instead of landing in their own Gmail inbox.

CV-Pulse solves this in one clean, light-themed workspace.

---

## Screenshots & Featured Images

### Dashboard — Score Ring, Top 3 Fixes & Fix My CV
![CV-Pulse Dashboard](docs/screenshots/dashboard.jpg)

### Home Page — Hero & Visual Backdrop
![CV-Pulse Hero Backdrop](client/public/images/bg-hero.webp)

> **Note:** Add a full-page screenshot of the live Home Hero at `docs/screenshots/home.png` and embed it with `![CV-Pulse Home Page](docs/screenshots/home.png)` if desired.

### Featured Sections

| Before / After Sample CV Comparison | 3D Roles Skill Matrix Gallery | Fix My CV (Truthful AI Rewriter) |
| --- | --- | --- |
| ![Before After CV Slider](docs/screenshots/feature-before-after.jpg) | ![Roles We Score For](docs/screenshots/feature-roles.jpg) | ![Fix My CV Modal](docs/screenshots/feature-fix-cv.jpg) |

---

## Key Features

### 1. Hybrid 1–100 CV Scoring Rubric
Instead of letting an LLM invent an arbitrary number, CV-Pulse combines deterministic code checks with Zod-validated AI feedback and caches results by `(resumeId, targetRole, textHash, profileHash)`:

| Category | Max | How It Is Computed |
| --- | --- | --- |
| **Education & marks** | `15` | Deterministic code: normalizes CGPA (`4.0` / `5.0`) or percentage (`100`) + degree relevance bonus |
| **Skills match for target role** | `25` | Deterministic code: matches parsed CV + profile skills against `server/src/data/roleSkills.json` (core, supporting & aliases) |
| **Projects** | `20` | AI judgement: real-world relevance, technical depth, live demos/GitHub links, measurable impact |
| **Experience / internships** | `15` | Hybrid: deterministic years/project baseline + AI relevance evaluation (freshers aren't penalized heavily for 0 job years) |
| **Resume quality & ATS format** | `15` | AI judgement: clarity, section structure, action verbs, quantified results, length |
| **Presentation & links** | `10` | Hybrid: deterministic GitHub/LinkedIn/portfolio detection + AI readability check |

### 2. Fix My CV (Side-by-Side Editor + ATS PDF/DOCX Export)
- Asks optional, skippable questions for missing project metrics, internships, GitHub, LinkedIn, and portfolio links.
- Suggests missing role skills as `"Do you know this?"` toggles — never adding skills unless explicitly confirmed.
- Rewrites summary and bullet points with action verbs and runs a **deterministic factuality guard** rejecting invented companies, unconfirmed skills, or invented numbers.
- Saves the improved CV as a **new** `Resume` in MongoDB GridFS (without overwriting the original), re-scores it with the same rubric, and exports single-column ATS **PDF** (`pdfkit`) and **DOCX** (`docx`).

### 3. Verified HR Directory & Job-Post Extractor
- User-submitted contacts require a public `sourceUrl` and start as `pending` until approved by a moderator/admin.
- **Paste a Job Post**: AI extracts company, city, role, requirements, and HR email *only* if the exact email appears in the pasted text (no guessing).
- Per-user **Report** hides a contact only for that user and flags it for admin review; only admins/moderators can globally `opt_out` a contact.
- Server-side pagination (`page`, `limit`) with city, role tag, and keyword filters.

### 4. Grounded Cover Letters & Gmail Sending
- Drafts 150–220 word cover letters strictly from CV/profile facts with tone options (`professional`, `concise`, `enthusiastic`).
- Gmail-style bottom-right composer (full-screen sheet on mobile) with explicit **Send** click required for every email.
- Built-in safeguards: `15/day` atomic quota reservation (released on failure), `30-day` cooldown per HR email, unique `(userId, contactId, role)` index, DNS MX/A/AAAA validation (`8.8.8.8` / `1.1.1.1`), and bounce status detection.

### 5. Admin Dashboard (`/admin`)
- **Role-based access**: `super_admin` (via `ADMIN_EMAILS`), `moderator` (Contacts & Feedback only), and `user`. Suspended users are blocked on the server (`403 ACCOUNT_SUSPENDED`).
- **Contacts Moderation**: Review `Pending` contacts (with automated email/MX/website `checkResult` badges and bulk approve), handle `Reported` contacts, edit/delete `All Contacts`, and import CSVs.
- **Users Management**: Search/paginate users, change roles, and suspend/restore accounts.
- **History (Audit Log)**: 90-day TTL logs for logins, failed logins, CV uploads/scores, emails sent/failed, and admin actions. IP addresses and coarse device info (`deviceType`, `os`, `browser`) are recorded **only** on security events for super admins and automatically deleted after 30 days.
- **Traffic & Feedback**: Anonymous daily page views, visitors, signups, active users, emails sent, and device/OS/browser charts (7 & 30 days, zero IP storage), plus user feedback ratings/resolution.

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser (React 19 + Vite + Tailwind v4)"] -->|"/api/* rewrite (first-party cookies)"| Vercel["Vercel Hosting"]
  Vercel -->|"Proxy /api/*"| API["Express API (Render / Node 24)"]
  API --> Auth["Google OAuth 2.0 (openid email profile)"]
  API --> Parser["pdf-parse / mammoth + Magic-Byte Check"]
  API --> Scoring["Hybrid Scorer + Fix My CV (pdfkit / docx)"]
  API --> AI["AI Wrapper (Gemini / Groq + Zod)"]
  API --> DB[("MongoDB Atlas + GridFS")]
  API --> Gmail["Gmail API (gmail.send + MIME Attachment)"]
  API --> Crypto["AES-256-GCM Token Encryption"]
```

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router 7, Zustand, Axios, Motion, OGL, Lucide Icons, Sonner
- **Backend:** Node.js (ESM), Express 4, Mongoose 8, MongoDB GridFS, Zod, Multer (memory storage), `pdf-parse`, `mammoth`, `pdfkit`, `docx`, `googleapis`, Helmet, CORS, `express-rate-limit`
- **AI Providers:** Pluggable wrapper (`server/src/services/ai.js`) supporting **Gemini** (`gemini-2.5-flash`) and **Groq** (`llama-3.3-70b-versatile`) with retry backoff and Zod JSON schema validation
- **Security:** `httpOnly` `sameSite: 'lax'` JWT cookies, OAuth `state` verification, AES-256-GCM encrypted Gmail refresh tokens, file magic-byte checks (`%PDF-` / `PK\x03\x04`), proxy-aware IP extraction for security events, and full account/data deletion (`DELETE /api/users/me`)

---

## Project Structure

```text
CV-Pulse/
├── client/                  # Vite + React 19 + Tailwind v4 frontend (Vercel)
│   ├── public/images/       # Hero background WebP images & texture
│   ├── src/
│   │   ├── api/             # Axios instance & endpoint helpers (/api in prod)
│   │   ├── components/      # Layout, Topbar, Sidebar, MobileNav, ComposeModal, FixCvModal, ui/, effects/
│   │   ├── pages/           # Landing, Dashboard, Profile, MyCVs, Directory, Drafts, Sent, Settings, Admin, Privacy
│   │   └── store/           # authStore & uiStore (Zustand)
│   └── vercel.json          # /api/* proxy rewrite to Render + SPA fallback
├── server/                  # Express + Mongoose + GridFS backend (Render)
│   ├── src/
│   │   ├── config/          # Zod env validation & MongoDB connection
│   │   ├── controllers/     # Auth, Profile, Resume, Score, Contact, Application, Gmail, Admin, User
│   │   ├── data/            # roleSkills.json (10 roles + skill aliases)
│   │   ├── middleware/      # JWT auth, RBAC admin guards, Multer upload, Zod validate, rate limiters
│   │   ├── models/          # User, Resume, ScoreReport, Contact, Application, ActivityLog, DailyTraffic, Feedback
│   │   ├── routes/          # Express route definitions
│   │   ├── scripts/         # Dev contact seed, pending migration, CSV checker/importer
│   │   ├── services/        # ai.js, resumeParser.js, scoring.js, cvFixer.js, coverLetter.js, jobExtractor.js, gmail.js, gridfs.js, sendGuards.js, activityLog.js, crypto.js
│   │   └── utils/           # csv.js, userAgent.js
│   └── tests/               # Vitest unit test suites
├── docs/
│   ├── API.md               # Endpoint reference
│   └── screenshots/         # Dashboard & feature screenshots
├── docker-compose.yml       # Local multi-container setup
├── render.yaml              # Render backend blueprint
└── .github/workflows/ci.yml # GitHub Actions CI (client lint/build + server tests)
```

---

## Local Setup

### 1. Prerequisites
- Node.js 20+ (tested on Node 24)
- MongoDB Atlas URI (or local MongoDB)
- Google Cloud Project with **OAuth 2.0 Client ID** and **Gmail API** enabled

### 2. Environment Variables

Copy the example files and fill in your credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Generate a 32-byte base64 key for `TOKEN_ENCRYPTION_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

In **Google Cloud Console**, add both Authorized Redirect URIs for local dev:
- `http://localhost:5000/api/auth/google/callback`
- `http://localhost:5000/api/gmail/callback`

### 3. Install & Run

```bash
# Server
cd server
npm install
npm run seed:contacts   # Optional: seeds @example.com dev sample contacts
npm run dev

# Client (in a new terminal)
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Deployment (Vercel + Render + MongoDB Atlas)

- **Backend (Render):** Root Directory `server`, Build `npm install`, Start `npm start`, Health Check `/api/health`. Set `CLIENT_URL`, `GOOGLE_REDIRECT_URI`, and `GMAIL_REDIRECT_URI` to your `https://<app>.vercel.app` domain.
- **Frontend (Vercel):** Root Directory `client`, Build `npm run build`, Output `dist`. `client/vercel.json` proxies `/api/*` to Render so `httpOnly` auth cookies remain first-party.

---

## Testing & CI

```bash
# Server unit tests (Vitest: 9 files, 64 tests)
npm --prefix server test

# Client lint & production build
npm --prefix client run lint
npm --prefix client run build
```

---

Built by **Haris-Shahnawaz**
