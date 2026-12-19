# HDPlay 4u

A responsive movie and web-series discovery catalog built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **SQLite**.

> **Legal Media-Use Note:** HDPlay 4u is a legal media catalog and trailer/demo discovery platform. It does not scrape, host, embed, or distribute unauthorized copyrighted full-length movies. Playback uses official YouTube trailer embeds and authorized open-source/public-domain demo videos.

---

## Features & User Roles

- **Visitor:** Browse the public catalog, search and filter by type/industry/language/genre/platform/sort, view title details, watch official YouTube trailers or authorized demo clips, and register/sign in.
- **Registered User:** All visitor features plus personal Watchlist management, Watch History & Continue Watching progress tracking, and profile updates.
- **Admin:** All user features plus a protected Admin Dashboard to create, edit, delete, publish/unpublish media, toggle featured/trending/latest flags, and upload posters/backdrops via Cloudinary (with direct URL fallback).

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide Icons |
| Backend | Node.js, Express, better-sqlite3, Zod, Helmet, CORS, express-rate-limit |
| Auth | JWT in HttpOnly cookies + bcrypt password hashing |
| Database | SQLite database file (no database service required) |
| Image Storage | Cloudinary (optional; direct image URLs supported as fallback) |

---

## Architecture Overview

```text
Browser (React + Vite) ──HTTPS/JSON──▶ Express REST API ──SQL──▶ SQLite file
                                              │
                                              └──▶ Cloudinary (Poster/Backdrop uploads)
```

- The React client never connects directly to SQLite.
- Authentication uses JWT stored in an `HttpOnly` cookie (`hdplay_token`). In production (`NODE_ENV=production`), cookies use `SameSite=None; Secure` for cross-origin Vercel + Render deployments.
- Admin routes verify both JWT authentication and `role === 'admin'` server-side.

---

## Folder Structure

```text
HDMoviePlay/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/             # Axios instance & API modules
│   │   ├── components/      # Layout, media, auth, admin, common UI
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Home, Browse, MediaDetails, Watchlist, Profile, Login, Register, AdminDashboard
│   │   └── utils/           # Video URL parsing & formatting helpers
│   ├── .env.example
│   ├── vercel.json          # SPA rewrite rules for Vercel
│   └── package.json
├── server/                  # Express + SQLite REST API
│   ├── src/
│   │   ├── config/          # DB & Cloudinary config
│   │   ├── controllers/     # Auth, Media, User controllers
│   │   ├── middleware/      # Auth, AdminOnly, Validate, Upload, ErrorHandler
│   │   ├── models/          # User & Media schemas + indexes
│   │   ├── routes/          # Express route definitions
│   │   ├── seed/            # Sample catalog seeder & admin bootstrap script
│   │   ├── utils/           # AppError & video validation utilities
│   │   ├── validators/      # Zod request validation schemas
│   │   └── server.js        # App entry point
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v20+ (tested on v22.20.0) and **npm**
- **Cloudinary account** (optional, free tier, for image uploads)

---

## Local Setup (Windows PowerShell)

### 1. Backend Setup

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` and set a unique `JWT_SECRET` (at least 32 random characters) and `CLIENT_URL=http://localhost:5173`. SQLite will create `server/data/hdplay4u.sqlite` automatically; set `SQLITE_PATH` only if you want to store it elsewhere.

Start the API server:

```powershell
npm run dev
```

Verify health endpoint: `http://localhost:5000/api/health`

### 2. Seed Sample Catalog Data

```powershell
cd server
npm run seed
```

This upserts sample movies and web series (including Creative Commons Blender Open Movies for testing resume playback) without creating duplicates on repeated runs.

### 3. Bootstrap an Admin User

Never auto-promote the first registered user. Use the safe CLI script:

```powershell
cd server
$env:ADMIN_NAME="HDPlay Admin"
$env:ADMIN_EMAIL="admin@hdplay4u.local"
$env:ADMIN_PASSWORD="StrongPassword123"
npm run bootstrap:admin
```

### 4. Frontend Setup

```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Environment Variables

### `server/.env`
- `NODE_ENV` — `development` or `production`
- `PORT` — API port (default `5000`)
- `SQLITE_PATH` — SQLite file path (default: `server/data/hdplay4u.sqlite`)
- `JWT_SECRET` — Long random secret for signing JWTs
- `JWT_EXPIRES_IN` — Token lifetime (default `1d`)
- `CLIENT_URL` — Allowed CORS origin(s), comma-separated (e.g. `http://localhost:5173`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Optional Cloudinary credentials

### `client/.env`
- `VITE_API_URL` — Backend API base URL (e.g. `http://localhost:5000/api`)

---

## API Endpoint Summary

| Group | Method & Path | Access | Description |
|---|---|---|---|
| Health | `GET /api/health` | Public | API health status |
| Auth | `POST /api/auth/register` | Public | Register a new user |
| Auth | `POST /api/auth/login` | Public | Sign in & set HttpOnly cookie |
| Auth | `GET /api/auth/me` | Auth | Get current user profile |
| Auth | `PATCH /api/auth/me` | Auth | Update display name |
| Auth | `POST /api/auth/logout` | Auth | Clear auth cookie |
| Media | `GET /api/media` | Public | Paginated, filtered, sorted catalog |
| Media | `GET /api/media/featured` | Public | Featured titles |
| Media | `GET /api/media/trending` | Public | Trending titles |
| Media | `GET /api/media/latest` | Public | Latest titles |
| Media | `GET /api/media/:id` | Public | Title details & related titles |
| Media | `POST /api/media` | Admin | Create media |
| Media | `PUT /api/media/:id` | Admin | Update media |
| Media | `DELETE /api/media/:id` | Admin | Delete media |
| Media | `POST /api/media/upload` | Admin | Upload poster/backdrop to Cloudinary |
| Media | `GET /api/media/admin/stats` | Admin | Catalog statistics |
| User | `GET /api/user/watchlist` | Auth | Get saved watchlist |
| User | `POST /api/user/watchlist/:mediaId` | Auth | Add to watchlist |
| User | `DELETE /api/user/watchlist/:mediaId` | Auth | Remove from watchlist |
| User | `GET /api/user/history` | Auth | Get watch history |
| User | `POST /api/user/history` | Auth | Save/update playback progress |
| User | `DELETE /api/user/history/:mediaId` | Auth | Remove history item |

---

## Testing & Verification

Build the frontend for production:

```powershell
cd client
npm run build
```

Check backend syntax:

```powershell
cd server
node --check src/server.js
```

---

## Free-Tier Deployment

1. **Backend:** Deploy the `server` directory to a Node.js host with persistent disk storage. Set `SQLITE_PATH` to a path on that persistent disk, `NODE_ENV=production`, a strong `JWT_SECRET`, and `CLIENT_URL=https://your-vercel-app.vercel.app`.
2. **Frontend (Vercel Hobby):** Connect your repo, set root directory to `client`, build command `npm run build`, output directory `dist`, and set `VITE_API_URL=https://your-api-domain.example/api`.

**Important:** SQLite stores data in a local file. Do not deploy the database on an ephemeral filesystem: the catalog and user data can be lost when the service restarts or is redeployed. Confirm your host's persistent-disk support and backups. For horizontally scaled deployments, use a managed database such as PostgreSQL instead.

### Free-Tier Limitations
- Free backend instances (such as Render free web services) spin down after inactivity, causing a cold-start delay (30–60s) on the first request.
- Hosted persistent disks may have storage and bandwidth quotas.

---

## Troubleshooting

- **CORS errors in browser:** Ensure `CLIENT_URL` in `server/.env` matches the exact frontend origin (including protocol and port, without a trailing slash).
- **Auth cookie not persisting in production:** Ensure both frontend and backend are served over HTTPS and `NODE_ENV=production` is set on the backend so `SameSite=None; Secure` is enabled.
- **Cloudinary upload returns 503:** Cloudinary env vars are optional; either configure `CLOUDINARY_*` in `server/.env` or paste a direct image URL in the Admin form.
