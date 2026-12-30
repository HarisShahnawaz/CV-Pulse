# 📄 CV-Pulse — Job Application Web Application

![CV-Pulse Banner](docs/screenshots/Home.jpg)

> A full-stack web application that helps Pakistani freshers and tech job seekers score, improve and send their CVs, built with React, Node.js, Express and MongoDB.

🔗 **Live Demo:** [https://cv-pulse-online.vercel.app](https://cv-pulse-online.vercel.app)

---

## 📋 Table of Contents

- [About the Project](#-about-the-project)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Running the App](#running-the-app)
- [Deployment](#-deployment)
- [Project Structure](#-project-structure)
- [Screenshots](#-screenshots)
- [API Endpoints](#-api-endpoints)
- [Testing](#-testing)
- [Contributing](#-contributing)
- [Contact](#-contact)

---

## 📖 About the Project

**Score your CV. Apply in one click.**

Fresh graduates in Pakistan often send the same CV to dozens of software houses without knowing why they never hear back. CV-Pulse lets them sign in with Google, upload a CV, get a readiness score from 1 to 100, fix weak areas, find HR contacts, generate a cover letter from their own CV, and send the application from their own Gmail account.

---

## ✨ Features

### User Features
- 🔐 Google sign-in (OAuth 2.0)
- 📤 PDF and DOCX CV upload with AI parsing
- 👤 Profile with target role, preferred cities, education and skills
- 📱 Responsive design for desktop and mobile
- 📊 **CV Score (1–100):**

| Category | Max | How It Is Computed |
|---|---|---|
| Education & marks | 15 | Code: normalised CGPA or percentage, plus degree relevance |
| Skills match for target role | 25 | Code: CV and profile skills against `roleSkills.json` |
| Projects | 20 | AI: relevance, technical depth, links and impact |
| Experience / internships | 15 | Code baseline plus AI evaluation |
| Resume quality & ATS format | 15 | AI: clarity, structure, action verbs and length |
| Presentation & links | 10 | Code link detection plus AI readability check |

- 🛠️ **Fix My CV:**
  - ❓ Optional questions for missing details
  - ✏️ Side-by-side before and after editor
  - ✅ Suggested skills are added only if you confirm them
  - 🛡️ Factuality guard rejects invented companies, unconfirmed skills and numbers
  - 📥 ATS-friendly single-column PDF and DOCX export
  - 🗂️ Saved as a new CV, so the original stays unchanged
- 🏢 **HR Directory:**
  - 🔍 Filter by city, role and keyword, with pagination
  - 📋 Paste a job post to extract contact details, with no guessed emails
  - 🚩 Report a contact to hide it and flag it for review
- ✉️ **Cover Letters and Gmail Sending:**
  - 📝 150–220 word letters based only on your CV and profile
  - 🎚️ Professional, concise or enthusiastic tone
  - 👆 Nothing is sent until you click **Send**
  - ⏱️ 15 emails per day and a 30-day cooldown per HR email
  - 🌐 DNS check on the recipient's domain

### Admin Dashboard Features
- 🔑 **Roles:** super admin, moderator and user
- 🏢 **Contacts Moderation:** approve pending contacts, handle reports, edit, delete and import CSV
- 👥 **User Management:** search users, change roles, suspend and restore accounts
- 📝 **History:** logins, CV uploads and scores, emails and admin actions, kept for 90 days
- 📈 **Traffic:** anonymous page views, visitors, signups and device charts for 7 and 30 days
- 💬 **Feedback:** read and resolve user ratings and messages

---

## 🧰 Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| [React 19](https://react.dev/) | UI library |
| [Vite](https://vitejs.dev/) | Build tool and dev server |
| [Tailwind CSS v4](https://tailwindcss.com/) | Utility-first styling |
| [React Router](https://reactrouter.com/) | Client-side routing |
| [Zustand](https://zustand-demo.pmnd.rs/) | State management |
| [Axios](https://axios-http.com/) | HTTP client |
| [Motion](https://motion.dev/) | Animations |

### Backend
| Technology | Purpose |
|---|---|
| [Node.js](https://nodejs.org/) | JavaScript runtime |
| [Express.js](https://expressjs.com/) | REST API framework |
| [MongoDB](https://www.mongodb.com/) + GridFS | Database and CV file storage |
| [Mongoose](https://mongoosejs.com/) | MongoDB ODM |
| [JWT](https://jwt.io/) | Session tokens in `httpOnly` cookies |
| [Zod](https://zod.dev/) | Validation |
| Gmail API | Sending applications |
| Gemini / Groq | AI parsing, scoring and writing |
| pdf-parse, mammoth | Reading PDF and DOCX files |
| pdfkit, docx | Generating PDF and DOCX files |

### Security
- 🔒 Gmail refresh tokens encrypted with AES-256-GCM
- 🧾 File type checks on uploads
- 🚦 Rate limiting, Helmet and CORS
- 🗑️ Users can delete their account and data

### Architecture

```mermaid
flowchart LR
  Browser["Browser (React)"] -->|"/api/*"| Vercel["Vercel"]
  Vercel -->|"Proxy"| API["Express API (Render)"]
  API --> Auth["Google OAuth"]
  API --> AI["Gemini / Groq"]
  API --> DB[("MongoDB Atlas + GridFS")]
  API --> Gmail["Gmail API"]
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [npm](https://www.npmjs.com/)
- [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or local MongoDB
- Google Cloud project with an OAuth 2.0 Client ID and the Gmail API enabled

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/HarisShahnawaz/CV-Pulse.git
   cd CV-Pulse
   ```

2. **Install frontend dependencies**
   ```bash
   cd client
   npm install
   ```

3. **Install backend dependencies**
   ```bash
   cd ../server
   npm install
   ```

### Environment Variables

From the project root, copy the example files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Fill in `server/.env`:

```env
# Server
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

# Database
MONGO_URI=your_mongodb_connection_string

# Security
JWT_SECRET=your_jwt_secret
TOKEN_ENCRYPTION_KEY=your_32_byte_base64_key

# Google
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
GMAIL_REDIRECT_URI=http://localhost:5000/api/gmail/callback

# AI (gemini or groq)
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key

# App
DAILY_SEND_LIMIT=15
ADMIN_EMAILS=your_admin_email
```

Generate `TOKEN_ENCRYPTION_KEY` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

In Google Cloud Console, add both redirect URIs shown above.

### Running the App

**Start the backend server:**
```bash
cd server
npm run dev
```

**Start the frontend (in a new terminal):**
```bash
cd client
npm run dev
```

The app will be available at **http://localhost:5173**

---

## ☁️ Deployment

| Part | Platform | Settings |
|---|---|---|
| Frontend | Vercel | Root `client`, build `npm run build`, output `dist` |
| Backend | Render | Root `server`, build `npm install`, start `npm start`, health check `/api/health` |
| Database | MongoDB Atlas | Set `MONGO_URI` on Render |

On Render, set `CLIENT_URL` to your Vercel address, and point `GOOGLE_REDIRECT_URI` and `GMAIL_REDIRECT_URI` to that same domain. `client/vercel.json` forwards `/api/*` to Render.

---

## 📁 Project Structure

```text
CV-Pulse/
├── client/                  # React frontend
│   ├── public/images/
│   └── src/
│       ├── api/             # API call functions
│       ├── components/      # Reusable UI components
│       ├── pages/           # Route-level pages
│       └── store/           # Zustand stores
├── server/                  # Node.js backend
│   ├── src/
│   │   ├── config/          # Env and database config
│   │   ├── controllers/     # Route handlers
│   │   ├── data/            # Role skills
│   │   ├── middleware/      # Auth, admin roles, uploads, rate limits
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # Express routes
│   │   ├── scripts/         # Seed and import scripts
│   │   ├── services/        # AI, scoring, CV fixer, Gmail, storage
│   │   └── utils/
│   └── tests/               # Vitest tests
├── docs/                    # API reference and screenshots
├── docker-compose.yml
├── render.yaml
└── README.md
```

---

## 📸 Screenshots

| Home Page | Dashboard | Profile |
|---|---|---|
| ![Home](docs/screenshots/Home.jpg) | ![Dashboard](docs/screenshots/dashboard.jpg) | ![Profile](docs/screenshots/profile.png) |

---

## 🔌 API Endpoints

The main endpoints are listed below. See [docs/API.md](docs/API.md) for the full reference.

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/google` | Start Google sign-in |
| GET | `/api/auth/google/callback` | Complete sign-in |
| GET | `/api/auth/me` | Get the logged-in user |
| POST | `/api/auth/logout` | Log out |

### Profile and CVs
| Method | Endpoint | Description |
|---|---|---|
| PUT | `/api/profile` | Update profile |
| GET | `/api/resumes` | List CVs |
| POST | `/api/resumes` | Upload a CV |
| PATCH | `/api/resumes/:id/primary` | Set primary CV |
| DELETE | `/api/resumes/:id` | Delete a CV |
| GET | `/api/scores/latest` | Get latest score |
| POST | `/api/scores/:resumeId` | Score a CV |

### HR Directory
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/contacts` | List contacts |
| POST | `/api/contacts` | Submit a contact |
| POST | `/api/contacts/extract-job` | Extract details from a job post |

### Applications and Gmail
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/applications` | List applications |
| POST | `/api/applications/draft` | Create a cover letter draft |
| POST | `/api/applications/:id/regenerate` | Regenerate the letter |
| PUT | `/api/applications/:id` | Edit a draft |
| POST | `/api/applications/:id/send` | Send the application |
| DELETE | `/api/applications/:id` | Delete a draft |
| GET | `/api/gmail/connect` | Connect Gmail |
| POST | `/api/gmail/disconnect` | Disconnect Gmail |
| DELETE | `/api/users/me` | Delete account and data |

---

## 🧪 Testing

```bash
# Server unit tests
npm --prefix server test

# Client lint and production build
npm --prefix client run lint
npm --prefix client run build
```

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature-name`
5. Open a Pull Request

---

## 📬 Contact

**Haris Shahnawaz**

- GitHub: [HarisShahnawaz](https://github.com/HarisShahnawaz)
- Email: harisshahnawaz97@gmail.com

---

<p align="center">Made with ❤️ by Haris Shahnawaz</p>
