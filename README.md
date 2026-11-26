# AuraAcademy — Campus Intelligence & Student Management System

AuraAcademy is a full-stack academic operations and student management portal built with React, Tailwind CSS, Express 5, and SQLite (with optional PostgreSQL support). It provides role-based workspaces for Administrators, Faculty, and Students across enrollment, attendance tracking, gradebooks, courses, campus finance, and institutional reporting.

---

## Key Features

- **Role-Based Access Control (JWT + RBAC):** Dedicated portals for **Admin**, **Faculty**, and **Student** accounts with invite-code-gated faculty registration and password hashing (`bcryptjs`).
- **Interactive Dashboard & Analytics:** Live KPI cards, enrollment distribution, attendance trends, and department metrics.
- **Scholar Directory & Digital Student IDs:** Full student CRUD, search/filtering, profile modals, and QR-enabled digital student ID cards (`qrcode`, `jspdf`).
- **Attendance Management:**
  - **Section Register:** Semester-wise (`1st Sem` – `4th Sem`) and section-wise (`Sec-A` / `Sec-B`) subject attendance ledger with inline editing, risk flagging, and CSV export.
  - **Daily Roll Call:** Date-based roll call (`Present`, `Late`, `Absent`), bulk "Mark All Present", at-risk (<75%) filtering, and warning dispatch.
- **Gradebook & Transcripts:** Read-only scholar transcript view, 6-core-subject evaluation modal (preventing duplicate subject entries while allowing mark updates), GPA calculation, and Dean's List tracking.
- **Courses, Finance & Reports:** Course catalog management, tuition/fee invoice tracking with online settlement & receipts, and institutional reports.
- **Light & Dark Theme Support:** Full Light and Dark mode toggle across the landing page, creator showcase, navigation, modals, and portal views.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Framer Motion, Lucide React, Tabler Icons |
| **Backend** | Node.js, Express 5, Zod validation, JWT (`jsonwebtoken`), Helmet, CORS, Express Rate Limit |
| **Database** | Embedded SQLite (`better-sqlite3`) by default; optional PostgreSQL (`pg`) |
| **Utilities** | `jspdf`, `qrcode`, `nodemailer`, `canvas-confetti` |
| **Testing & Quality** | Vitest, React Testing Library, Supertest, ESLint 9 |

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **npm**

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update values as needed:

```bash
cp .env.example .env
```

Key variables in `.env`:
- `PORT` — Server port (default: `3000`)
- `JWT_SECRET` — Secret key for signing JWT tokens (generate with `openssl rand -hex 32`)
- `ALLOWED_ORIGINS` — Comma-separated allowed CORS origins (e.g. `http://localhost:3000`)
- `FACULTY_INVITE_CODE` — Authorization code required for faculty sign-up (default in example: `AURA-FACULTY-2026`)
- `DATABASE_URL` — Optional PostgreSQL connection string (leave unset to use embedded SQLite)
- `SMTP_*` — Optional SMTP credentials for transactional email alerts (falls back to simulated audit-logged outbox if omitted)

### 3. Run in Development Mode

Starts the Vite dev server with the integrated Express API middleware on `http://localhost:3000`:

```bash
npm run dev
```

### 4. Production Build & Start

Build the frontend bundle and start the Express server:

```bash
npm run build
npm start
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server (`http://localhost:3000`) with API plugin |
| `npm run build` | Build production frontend assets into `dist/` |
| `npm start` | Start the production Express server (`server/index.js`) |
| `npm run server` | Alias to run `server/index.js` |
| `npm run lint` | Run ESLint with `--max-warnings=0` |
| `npm test` | Run automated Vitest test suite |
| `npm run migrate` | Run SQLite schema migrations (`server/migrate.js`) |
| `npm run migrate:pg` | Run PostgreSQL schema migrations (`server/migrate-pg.js`) |
| `npm run backup` | Create a database backup (`server/backup.js`) |
| `npm run backup:restore` | Restore a database backup (`server/restore.js`) |

---

## Project Structure

```text
├── public/                 # Static assets, hero artwork, and team media
├── server/                 # Express 5 API, SQLite/PostgreSQL adapters, auth, migrations
│   ├── app.js              # Express app setup, security middleware, routes
│   ├── index.js            # Production server entry point
│   ├── db.js               # SQLite database initialization & queries
│   ├── postgres-adapter.js # Optional PostgreSQL adapter
│   └── migrations/         # Database migration scripts
├── src/
│   ├── components/         # UI views (Dashboard, Attendance, Gradebook, Finance, etc.)
│   ├── context/            # StudentContext (global state, auth, theme, API sync)
│   ├── data/               # Mock/reference constants
│   └── lib/                # Helper utilities (avatars, formatting)
├── tests/                  # Vitest + Supertest + React Testing Library suites
├── Dockerfile              # Container build configuration
├── docker-compose.yml      # Multi-service container setup
├── render.yaml             # Render deployment blueprint
└── vite.config.js          # Vite + API plugin configuration
```

---

## Team AuraAcademy

| # | Name | Role | Focus |
|---|---|---|---|
| 01 | **Subhajit Banerjee** | Team Leader | System architecture, institutional workflows, and overall project direction |
| 02 | **Sayan Chatterjee** | Frontend Dev & Testing | Interface craft, Light & Dark theming, interactive flows, and quality assurance |
| 03 | **Arindam Mallik** | Backend Dev | Data modeling, authentication security, API reliability, and server performance |
