# MERN Stack Personal Portfolio

A modern, responsive personal portfolio built with the **MERN Stack** (**MongoDB**, **Express**, **React**, **Node.js**) featuring smooth animations, dark/light theming, interactive project filtering, case-study modals, and a contact API with MongoDB persistence plus free **Web3Forms / FormSubmit** email forwarding.

## Project Structure

- `package.json` — Root workspace scripts (`install:all`, `dev`, `build`, `start`, `seed`)
- `server/` — Node.js + Express + Mongoose backend API
  - `src/index.js` — Express server, CORS, `/api/health`, API routes, production static serving
  - `src/config/db.js` — MongoDB connection with graceful in-memory fallback
  - `src/models/Project.js` & `src/models/Message.js` — Mongoose schemas
  - `src/routes/projects.js` — `GET /api/projects`
  - `src/routes/messages.js` — `POST /api/messages` (validation, honeypot, MongoDB + free Message API relay)
  - `src/seed.js` — Upserts default projects into MongoDB
- `client/` — React 18 + Vite frontend
  - `src/components/` — `Navbar`, `Hero`, `About`, `Skills`, `Projects`, `ProjectModal`, `Contact`, `Footer`, `Toast`
  - `src/styles/index.css` — Responsive CSS tokens, dark/light themes, and animations

## Prerequisites

1. **Node.js (v18+ LTS)** and **npm**
2. **MongoDB** (local Community Server or a free MongoDB Atlas M0 URI) — optional for local UI preview, since the Express backend includes an automatic in-memory fallback when `MONGODB_URI` is unavailable.

## Setup & Run

```powershell
# 1. Install dependencies for root, server, and client
npm install
npm run install:all

# 2. Configure environment variables
Copy-Item server\.env.example server\.env

# 3. (Optional) Seed MongoDB with initial projects
npm run seed

# 4. Run Express API (port 5000) + React Vite dev server (port 5173)
npm run dev
```

## Enabling Free Email Forwarding

Edit `server/.env`:
- **Web3Forms** (250 free submissions/month): set `MESSAGE_API_PROVIDER=web3forms` and `WEB3FORMS_ACCESS_KEY=<your_key>` from https://web3forms.com/
- **FormSubmit** (unlimited free, no signup): set `MESSAGE_API_PROVIDER=formsubmit` and `FORMSUBMIT_EMAIL=<your_real_email>`
