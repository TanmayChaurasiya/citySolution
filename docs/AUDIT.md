# Phase 1: Architecture, Environment & Codebase Audit
**Project:** Civic·Ops — ITTS (Issue Triage & Tracking System)  
**Project Code:** PS-A04 (Civic Issue Heatmap for Indian Cities)  
**Pilot City:** Lucknow, Uttar Pradesh, India  
**Date:** November 2026  
**Status:** PHASE 1 COMPLETED (Read-Only Audit — No Code Modified)

---

## 1. Environment Inspection Results

An automated inspection of the host operating environment was executed with the following findings:

| Tool / Service | Detected Version / Status | Notes & Constraints |
|---|---|---|
| **Operating System** | Windows (x64) | PowerShell execution environment |
| **Node.js** | `v24.21.0` | ✅ Modern Node.js LTS/Current; fully supports ES modules and native fetch |
| **npm** | `11.19.0` | ✅ Package manager verified |
| **PostgreSQL Client (psql)** | `psql (PostgreSQL) 18.6` | ✅ PostgreSQL 18 installed |
| **PostgreSQL Service** | `postgresql-x64-18` (Running) | ✅ Active on `localhost:5432`; requires database password credentials for `postgres` user |
| **PostGIS Extension** | Pending auth verification | Fallback available: standard lat/lng columns + bounding-box & Haversine queries |
| **Docker** | Not installed / Not in PATH | Services must run directly on the host or via cloud instances |
| **Docker Compose** | Not installed | No container orchestration on local machine |
| **Bun** | Not installed | npm is the primary package manager |
| **Python** | `Python 3.13.17` | Available for auxiliary utilities |
| **Git Repository** | Initialized on branch `main` | Clean working tree desired; working copy has uncommitted files |

---

## 2. Hosting Topology & Cloudflare Conflict Analysis

### The Conflict: `wrangler.jsonc` vs. Express + Socket.IO
The root directory contains `wrangler.jsonc`:
```json
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "tanstack-start-app",
  "compatibility_date": "2025-09-24",
  "compatibility_flags": ["nodejs_compat"],
  "main": "@tanstack/react-start/server-entry"
}
```
And `vite.config.ts` incorporates `@cloudflare/vite-plugin` build steps.

**Technical Incompatibility:**
- Cloudflare Workers run on V8 isolates with strict request-response lifecycles, memory limits (128MB), and execution timeouts.
- **Express.js**, **Socket.IO** (stateful WebSockets requiring sticky sessions or persistent TCP connections), and direct **Prisma PostgreSQL pooling** cannot run inside standard Cloudflare Workers without external gateway proxies (e.g. Prisma Accelerate, Cloudflare Queues/Durable Objects).

### Recommended Hosting Topology:
```
┌─────────────────────────────────┐       ┌──────────────────────────────────────┐
│       FRONTEND (Client/SSR)     │       │          BACKEND API & WS            │
│ Cloudflare Pages / Static Edge  │ ────▶ │ Node.js + Express + Socket.IO Server │
│        (Port 3000 / Edge)       │       │       (Deployed on Railway / VPS)    │
└─────────────────────────────────┘       └──────────────────┬───────────────────┘
                                                             │ Prisma ORM
                                                             ▼
                                          ┌──────────────────────────────────────┐
                                          │          DATABASE & STORAGE          │
                                          │ PostgreSQL 18 (+ PostGIS if enabled) │
                                          │ Cloudinary (or local disk fallback)  │
                                          └──────────────────────────────────────┘
```

1. **Monorepo Structure:** Keep backend inside `/server` within this repository.
2. **Local Development:** Run Frontend on `http://localhost:3000` (Vite) and Backend on `http://localhost:5000` (Express + Socket.IO). Configure Vite proxy or CORS allowlist.
3. **Production Deployment:**
   - **Frontend:** Cloudflare Pages (built as client SPA or static TanStack Router bundle) or Render/Vercel.
   - **Backend:** Railway, Render Web Service, or Linux VPS with Node.js 24 + PM2 / Docker.
   - **Database:** Local PostgreSQL for dev; managed PostgreSQL (Supabase, Neon, Railway) for production.

---

## 3. Route & Component Architecture Map

### Routes (`src/routes/`):
All routes use TanStack Router file-based route definitions and are generated into `src/routeTree.gen.ts`:

| Route Path | File Location | Intended Role | Current Status |
|---|---|---|---|
| `/` | `src/routes/index.tsx` | Public | Operational (mock stats, role navigation cards, MapClient preview) |
| `/login` | `src/routes/login.tsx` | Public | Operational (mock persona switcher setting `localStorage`) |
| `/admin` | `src/routes/admin.tsx` | Admin | Operational (mock city KPIs, heatmap, dept progress bars) |
| `/head` | `src/routes/head.tsx` | Dept Head | Operational (mock allotment queue, worker buttons, cross-dept tab) |
| `/worker` | `src/routes/worker.tsx` | Field Worker | Operational (mock To Do / In progress / Completed lanes) |
| `/dashboard` | `src/routes/dashboard.tsx` | Public | Operational (mock city resolution rate, heatmap, area breakdown) |
| `/citizen/` | `src/routes/citizen.index.tsx` | Citizen | Operational (mock recent report cards, new report button) |
| `/citizen/report` | `src/routes/citizen.report.tsx` | Citizen | Operational (mock file reader, simulated AI timeout, mock GPS) |
| `/citizen/$id` | `src/routes/citizen.$id.tsx` | Citizen | Operational (mock 6-step timeline, before/after cards, verify button) |
| `__root.tsx` | `src/routes/__root.tsx` | Shell Root | HTML root shell, meta tags, stylesheet links, 404 handler |

### Custom Component Map:
- **`src/components/Shell.tsx`**: Master responsive navigation, header, dynamic user pill, logout action, title banner, footer. Used across all 8 feature views.
- **`src/components/MapClient.tsx`**: SSR-safe client-side dynamic wrapper importing `MapView.tsx` after browser mount.
- **`src/components/MapView.tsx`**: Real Leaflet interactive map with CARTO Dark tiles, procedural ward polygons, circle markers, popups, and `leaflet.heat` density layer.
- **`src/components/StatusBadge.tsx`**: Reusable `StatusBadge` and `PriorityDot` chips for consistent status styling.
- **`src/components/Heatmap.tsx`**: Unused standalone SVG grid component (superseded by MapView).

---

## 4. Mock Data, LocalStorage & Dead Handlers Inventory

Every location in the current project where data is simulated, held in memory, or stored in browser storage:

| File Location | Line Numbers / Symbols | Implementation Detail | Target Replacement in Backend |
|---|---|---|---|
| `src/lib/mock-data.ts` | Lines 5–11 (`DEPARTMENTS`) | 5 hardcoded departments (`roads`, `water`, `garbage`, `electricity`, `drainage`) | Seeded `Departments` DB table |
| `src/lib/mock-data.ts` | Line 13 (`AREAS`) | 6 hardcoded areas (`Sector 7`, `Sector 12`, etc.) | Seeded `Areas` table (Lucknow wards) |
| `src/lib/mock-data.ts` | Lines 38–48 (`MOCK_ISSUES`) | 9 static complaints (`CIV-1042` to `CIV-1050`) | `Complaints` table in PostgreSQL |
| `src/lib/mock-data.ts` | Lines 50–56 (`WORKERS`) | 5 static worker personas (`W-118`, `W-204`, etc.) | `Workers` table linked to `Users` |
| `src/lib/mock-data.ts` | Lines 58–67 (`STATUS_LABEL`) | 6 hardcoded statuses | 9-stage server-enforced state machine |
| `src/lib/store.ts` | Lines 5–31 (`issuesStore`) | In-memory singleton array with `listeners` Set | REST API endpoints via TanStack Query |
| `src/lib/store.ts` | Lines 53–85 (`useSession`) | `localStorage.getItem("civic.session")` | HttpOnly JWT access/refresh cookies |
| `src/routes/login.tsx` | Lines 31–47 (`submit`) | Sets role/id in `localStorage` without password check | `POST /api/auth/login` and `/api/auth/citizen/verify-otp` |
| `src/routes/citizen.report.tsx` | Lines 29–46 (`onFile`) | `FileReader.readAsDataURL` + `setTimeout` AI simulation | Multipart image upload + `MockClassifier` service |
| `src/routes/citizen.report.tsx` | Lines 48–59 (`captureGps`) | `Math.random()` coordinate generator | Real browser Geolocation API / Map click picker |
| `src/routes/citizen.report.tsx` | Lines 65–88 (`submit`) | Generates random `CIV-XXXX` and prepends to memory | `POST /api/complaints` with DB transaction |
| `src/routes/head.tsx` | Lines 30–32 (`allot`) | Mutates memory store directly | `POST /api/assignments` with audit log |
| `src/routes/worker.tsx` | Lines 23–25 (`start`, `complete`) | Sets `in_progress` or `resolved` with emoji "✅" | `PATCH /api/complaints/:id/status` + after-photo upload |
| `src/routes/worker.tsx` | Lines 64–66 (`Upload before`) | Dead button; only toggles local string state | Real multipart photo upload to `ComplaintImages` |
| `src/routes/citizen.$id.tsx` | Lines 22–24 (`verify`) | Sets `citizenVerified: true/false` directly in memory | `POST /api/complaints/:id/feedback` |

---

## 5. Dashboard Analysis: Existing vs. New Components

### Public Dashboard (`/dashboard`) & Admin Dashboard (`/admin`):
- **Currently Existing:**
  - High-level metric cards: Total reports, Open, Resolved, Citizen-verified.
  - Overall city resolution rate percentage card.
  - Department resolution list using native CSS progress bars (`style={{ width: pct }}`).
  - Open complaints by area list with numeric counts.
  - Leaflet live heatmap rendering issue points and cluster bounds.
- **New Components Required for Full-Stack Spec:**
  - **Recharts Department Pie / Donut Chart:** Interactive SVG chart displaying:
    - Department name, total assigned, resolved count, pending count, in-progress count.
    - SQL-computed resolution rate: `Resolved / Total assigned * 100`.
    - Average resolution time (hours/days).
    - Interactive click-through filtering to inspect that department's complaints.
  - **Advanced Heatmap Controls:**
    - Dynamic filter bar: Category multi-select, Department filter, Area filter, Date-range picker, Status toggles (Open vs. Resolved).
    - Real-time Socket.IO listener refreshing heatmap data when new complaints are created or resolved.
  - **Admin SLA Escalation Indicators:**
    - Visual badge for breached SLA deadlines (24h Critical, 72h High, 7d Med, 14d Low).

---

## 6. Dependency Review: Keep, Add, Conflicts

### Packages to Keep (Frontend):
- `react` (19.2), `react-dom` (19.2), `typescript` (5.8)
- `@tanstack/react-router`, `@tanstack/react-start`
- `tailwindcss` (v4), `clsx`, `tailwind-merge`, `class-variance-authority`
- `leaflet`, `react-leaflet`, `leaflet.heat`, `@types/leaflet`
- `lucide-react`, `@radix-ui/*` primitives

### Packages to Add:
1. **Frontend additions:**
   - `recharts` — for the Department Pie/Donut analytics chart.
   - `@tanstack/react-query` — server state management, query caching, optimistic mutations.
   - `socket.io-client` — real-time event subscriptions.
2. **Backend additions (`/server`):**
   - `express`, `@types/express` — HTTP application framework.
   - `prisma`, `@prisma/client` — database ORM and type generation.
   - `socket.io` — real-time bi-directional event engine.
   - `zod` — strict runtime schema validation on every request payload.
   - `helmet`, `cors`, `@types/cors` — security headers and cross-origin resource sharing.
   - `express-rate-limit` — brute-force protection on auth and OTP endpoints.
   - `bcrypt` or `argon2`, `@types/bcrypt` — password and OTP hashing.
   - `jsonwebtoken`, `@types/jsonwebtoken` — JWT access and refresh token management.
   - `multer`, `@types/multer` — multipart file upload handling.
   - `pino` (or `winston`) — structured logging.
   - `vitest`, `supertest`, `@types/supertest` — unit and integration test suite.

---

## 7. Data Flow Architecture: Current vs. Target

### Current Prototype Data Flow:
```
[User Action in Browser]
       │
       ▼
[TanStack Route Component]
       │
       ▼
[issuesStore in src/lib/store.ts] (JavaScript Array in RAM)
       │
       ▼
[Browser localStorage] ("civic.session" JSON string)
```

### Target Full-Stack Data Flow:
```
[User Action in Browser]
       │
       ▼
[TanStack Router Component]
       │
       ▼
[TanStack Query Hook (useQuery / useMutation)]
       │
       ▼
[Type-Safe API Client (Fetch / Axios with Auth Interceptors)]
       │ (HTTPS REST / Bearer Token)
       ▼
[Express.js Server on /server]
       │
  ├───▶ [Helmet / CORS / Rate Limiting Middleware]
  ├───▶ [JWT Authentication & Role-Based Authorization Middleware]
  ├───▶ [Zod Input Validation Middleware]
  │
  ▼
[Controller & Domain Services]
  ├── StatusMachineService (validates 9-phase transitions)
  ├── PriorityScoringEngine (calculates 0-100 score + nearby radius)
  ├── MultiDepartmentService (sequences primary + supporting tasks)
  ├── WorkerSuggestionEngine (ranks workers by area, workload, priority)
  └── MockClassifierService (AI category suggestion)
       │
       ▼
[Prisma ORM Client (with SQL Transactions)]
       │
       ▼
[PostgreSQL 18 Database] (Users, Complaints, History, Audits, Areas, etc.)
       │
       ▼
[Socket.IO Gateway] ──(WebSocket Push)──▶ [All Connected Stakeholder Browsers]
```

---

## 8. Risks, Constraints & Decisions Needed

### 1. PostgreSQL Authentication
- **Finding:** PostgreSQL 18 is running on port 5432, but connecting as `postgres` requires a password.
- **Action Needed:** Need the local PostgreSQL password or connection string (e.g. `postgresql://postgres:password@localhost:5432/civic_ops?schema=public`).

### 2. PostGIS vs. Haversine Spatial Fallback
- **Finding:** Cannot verify PostGIS extension until authenticated to PostgreSQL.
- **Strategy:** If PostGIS is unavailable, implement plain `lat` and `lng` floating-point columns with bounding-box index filtering and mathematical Haversine spherical distance calculation (already planned and supported in spec).

### 3. File Storage Fallback
- **Strategy:** Cloudinary fallback to local disk (`/server/uploads/`) is implemented automatically if Cloudinary credentials are not provided.

### 4. Git Branching
- **Finding:** The repository is on `main` with uncommitted files (`package-lock.json`, `src/components/MapView.tsx`, `src/routes/login.tsx`, and PDF/HTML presentation docs).
- **Recommendation:** Keep working on `main` or create dedicated phase branches (`phase-2-database`).

---
*End of Phase 1 Audit Report. Awaiting explicit authorization to proceed to Phase 2.*
