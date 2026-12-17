# PERN Stack Personal Portfolio

A modern, responsive personal portfolio built with the **PERN Stack** (**PostgreSQL**, **Express**, **React**, **Node.js**) featuring fast code-split loading, response compression, ETag caching, smooth animations, dark/light theming, interactive project filtering, case-study modals, and a contact API with PostgreSQL persistence plus free **Web3Forms / FormSubmit** email forwarding.

## Project Structure

- `package.json` — Root workspace scripts (`install:all`, `dev`, `build`, `start`, `seed`)
- `server/` — Node.js + Express + `pg` (PostgreSQL) backend API
  - `src/index.js` — Express server, gzip compression, CORS, `/api/health`, API routes, production static serving with long-lived asset caching
  - `src/config/db.js` — PostgreSQL connection pool with auto-schema migration and graceful in-memory fallback
  - `src/db/schema.js` — PostgreSQL tables and performance indexes
  - `src/models/` — PostgreSQL data repositories (`AdminUser`, `Profile`, `SiteSettings`, `Project`, `Message`, `EmailReply`, `Media`, `RevokedToken`)
  - `src/services/portfolioCache.js` — In-memory read-through cache with ETag invalidation
  - `src/routes/projects.js` — `GET /api/projects`
  - `src/routes/messages.js` — `POST /api/messages` (validation, honeypot, PostgreSQL + free Message API relay)
  - `src/seed.js` — Upserts default projects into PostgreSQL
- `client/` — React 18 + Vite frontend (route-split public & admin bundles)
  - `src/components/` — `Navbar`, `Hero`, `About`, `Skills`, `Projects`, `ProjectModal`, `Contact`, `Footer`, `Toast`
  - `src/styles/index.css` — Responsive CSS tokens, dark/light themes, and animations

## Prerequisites

1. **Node.js (v18+ LTS)** and **npm**
2. **PostgreSQL** (local PostgreSQL server or managed Postgres such as Neon / Supabase / RDS) — optional for local UI preview, since the Express backend includes an automatic in-memory fallback when `DATABASE_URL` is unavailable.

## Setup & Run

```powershell
# 1. Install dependencies for root, server, and client
npm install
npm run install:all

# 2. Configure environment variables
Copy-Item server\.env.example server\.env

# 3. (Optional) Seed PostgreSQL with initial projects
npm run seed

# 4. Run Express API (port 5002) + React Vite dev server (port 5173)
npm run dev
```

## Enabling Free Email Forwarding

Edit `server/.env`:
- **Web3Forms** (250 free submissions/month): set `MESSAGE_API_PROVIDER=web3forms` and `WEB3FORMS_ACCESS_KEY=<your_key>` from https://web3forms.com/
- **FormSubmit** (unlimited free, no signup): set `MESSAGE_API_PROVIDER=formsubmit` and `FORMSUBMIT_EMAIL=<your_real_email>`
