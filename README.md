# CV-Pulse

**Score your CV. Apply in one click.**

CV-Pulse is a Gmail-style web application built for Pakistani freshers and experienced job seekers to evaluate their CV readiness, organize verified HR contacts, draft grounded cover letters, and send applications directly from their own Gmail inbox.

> **Live Demo:** _Add your deployed Vercel client URL here after deploying._

---

## Problem Statement

Fresh graduates and developers in Pakistan often send the same generic CV to dozens of software houses without knowing why they never hear back:
- Missing target-role keywords or buried Final-Year Project (FYP) links.
- Unclear CGPA/marks presentation or weak ATS formatting.
- Copy-pasted cover letters that sound robotic or invent claims not on the CV.
- Applying from third-party forms where replies get lost instead of landing in their own Gmail inbox.

CV-Pulse solves this in one workspace:
1. **Explainable 1–100 CV Score:** Combines deterministic code checks (normalized CGPA/percentage, role skill matching via `roleSkills.json`, GitHub/LinkedIn/portfolio detection) with Zod-validated AI feedback.
2. **Verified HR Directory & Job-Post Extractor:** Stores contacts with public `sourceUrl` attribution, supports CSV import, and extracts company/role/requirements/HR email from pasted job posts without guessing emails.
3. **Grounded Cover Letters & Gmail Sending:** Drafts 150–220 word emails strictly from CV facts, lets you review/edit in a Gmail-style bottom-right composer, and sends via the `gmail.send` API with your CV attached.

---

## Architecture

```mermaid
flowchart LR
  User["User Browser (React 19 + Tailwind v4)"] -->|httpOnly JWT Cookie| API["Express API (Node 24)"]
  API --> Auth["Google OAuth 2.0 (openid email profile)"]
  API --> Parser["pdf-parse / mammoth + Magic-Byte Check"]
  API --> Scoring["Hybrid Scorer (Code Rubric + AI JSON/Zod)"]
  API --> AI["AI Wrapper (Gemini / Groq)"]
  API --> DB[("MongoDB Atlas")]
  API --> Gmail["Gmail API (gmail.send + MIME Attachment)"]
  API --> Crypto["AES-256-GCM Token Encryption"]
```

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Zustand, Axios, Lucide Icons
- **Backend:** Node.js (ESM), Express, Mongoose, Zod, Multer, `pdf-parse`, `mammoth`, `googleapis`, Helmet, CORS, `express-rate-limit`
- **AI:** Pluggable provider wrapper (`server/src/services/ai.js`) supporting **Gemini** (default) and **Groq** with strict Zod JSON validation
- **Security:** `httpOnly` JWT cookies, OAuth `state` verification, AES-256-GCM encrypted Gmail refresh tokens, file magic-byte checks, DNS MX validation, 15/day send cap, 30-day HR cooldown, and opt-out enforcement

---

## Screenshots

_Add screenshots after running locally or deploying:_
- `docs/screenshots/dashboard.png` — Dashboard with 1–100 Score Ring & Category Breakdown
- `docs/screenshots/directory.png` — Gmail-style HR Directory & Paste Job Post modal
- `docs/screenshots/compose.png` — Floating bottom-right Compose Modal & Sent Tracker

---

## Local Setup

### 1. Prerequisites
- Node.js 20+ (tested on Node 24)
- MongoDB Atlas URI (or local MongoDB)
- Google Cloud Project with **OAuth 2.0 Client ID** and **Gmail API** enabled

### 2. Configure Environment Variables

Copy the example files and fill in your credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Generate a 32-byte base64 key for `TOKEN_ENCRYPTION_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

In **Google Cloud Console**, add both Authorized Redirect URIs:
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

## Docker Setup

```bash
# Ensure server/.env is configured first
docker compose up --build
```

- Client: `http://localhost:5173`
- Server: `http://localhost:5000/api/health`

---

## Testing & CI

```bash
# Server unit tests (Vitest: scoring math + send-guard rules)
cd server
npm test

# Client lint & production build
cd client
npm run lint
npm run build
```

GitHub Actions workflow at [.github/workflows/ci.yml](.github/workflows/ci.yml) runs client lint/build and server tests on every push and pull request.

---

## Deployment (Vercel + Render)

1. **Server on Render:**
   - Use [render.yaml](render.yaml) (or create a Web Service with root directory `server`, build `npm install`, start `npm start`).
   - Set all required secrets in Render Environment Variables, updating `CLIENT_URL` to your Vercel URL and `GOOGLE_REDIRECT_URI` / `GMAIL_REDIRECT_URI` to your Render URL.
2. **Client on Vercel:**
   - Import the repo with root directory `client` ([client/vercel.json](client/vercel.json) handles SPA routing).
   - Set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
3. Update Google Cloud Console Authorized Redirect URIs and JavaScript Origins with your production Vercel & Render URLs.

---

## API Documentation

See [docs/API.md](docs/API.md) for the full endpoint reference.
