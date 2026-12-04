# CV-Pulse API Reference

Base URL: `/api`

All protected endpoints authenticate via the `httpOnly` JWT cookie `cvp_token` issued after Google OAuth login.

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns `{ status: "ok", service: "cv-pulse-api" }` |

## Authentication (`/api/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/google` | Public | Starts Google OAuth (`{ url }`) or finishes with `{ code, state }` |
| `GET` | `/api/auth/google` | Public | Redirects directly to Google OAuth (`openid email profile`) |
| `GET` | `/api/auth/google/callback` | Public | Verifies `cvp_oauth_state` cookie, upserts `User`, sets `cvp_token` |
| `POST` | `/api/auth/logout` | Public | Clears `cvp_token` cookie |
| `GET` | `/api/auth/me` | Required | Returns current user profile |

## Profile & Users

| Method | Path | Auth | Description |
|---|---|---|---|
| `PUT` | `/api/profile` | Required | Updates name, targetRole, preferredCities, education, experienceYears, skills |
| `DELETE` | `/api/users/me` | Required | Revokes Gmail token, deletes uploaded CVs, scores, applications, and user |

## Resumes (`/api/resumes`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/resumes` | Required (`aiLimiter`) | Uploads PDF/DOCX (`file`, max 5 MB), validates magic bytes, parses via AI |
| `GET` | `/api/resumes` | Required | Lists user's uploaded CVs |
| `PATCH` | `/api/resumes/:id/primary` | Required | Marks resume as primary |
| `DELETE` | `/api/resumes/:id` | Required | Deletes resume file, document, and associated score reports |

## Scoring (`/api/scores`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/scores/:resumeId` | Required (`aiLimiter`) | Runs hybrid (code + AI) 1–100 scoring, cached by `(resumeId, targetRole, textHash, profileHash)` |
| `GET` | `/api/scores/latest` | Required | Returns latest `ScoreReport` for the user's primary/latest CV |

## HR Directory (`/api/contacts`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/contacts` | Required | Search/filter by `city`, `roleTag`, `q` (excludes `opted_out`) |
| `POST` | `/api/contacts` | Required | Adds a contact (requires valid `sourceUrl`) |
| `POST` | `/api/contacts/import` | Required | Bulk CSV import (`companyName,city,hrEmail,website,careersUrl,sourceUrl,roleTags`) |
| `POST` | `/api/contacts/extract-job` | Required (`aiLimiter`) | Extracts company, role, requirements, and stated HR email from pasted job post |
| `POST` | `/api/contacts/:id/opt-out` | Required | Marks contact `opted_out` so no user can email them again |

## Applications (`/api/applications`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/applications/draft` | Required (`aiLimiter`) | Generates grounded AI cover letter draft for `{ contactId, resumeId?, role, tone? }` |
| `POST` | `/api/applications/:id/regenerate` | Required (`aiLimiter`) | Regenerates cover letter with `tone: "professional" | "concise" | "enthusiastic"` |
| `PUT` | `/api/applications/:id` | Required | Edits `role`, `subject`, or `coverLetter` on a draft |
| `POST` | `/api/applications/:id/send` | Required (`sendLimiter`) | Validates MX, quota (15/day), 30-day cooldown, and sends via Gmail API with CV attached |
| `GET` | `/api/applications` | Required | Lists applications (filterable by `?status=draft|sending|sent|failed`) |
| `GET` | `/api/applications/stats` | Required | Returns daily quota (`used`, `limit`, `remaining`) and `sentThisWeek` |
| `DELETE` | `/api/applications/:id` | Required | Deletes a draft or failed application |

## Gmail Connect (`/api/gmail`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/gmail/connect` | Required | Starts Google OAuth consent for `gmail.send` scope only |
| `GET` | `/api/gmail/callback` | Required | Verifies state, encrypts refresh token (AES-256-GCM), saves on user |
| `POST` | `/api/gmail/disconnect` | Required | Revokes Google token and deletes stored encrypted token |
