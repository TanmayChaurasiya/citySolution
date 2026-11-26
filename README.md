# 🏙️ Civic·Ops — ITTS UI (Issue Triage and Tracking System)

> **Next-Generation Civic Operations Console & Citizen Issue Resolution Platform**  
> An interactive, role-based web application connecting **Citizens**, **Department Heads**, **Field Workers**, and **City Administrators** with real-time geospatial heatmaps and AI-assisted triage.

---

## 📌 Executive Overview

**ITTS (Issue Triage and Tracking System)** is a modern municipal operations platform engineered to eliminate bureaucratic bottlenecks in urban governance. It delivers an end-to-end workflow: from citizen reporting with photographic evidence and GPS coordinates, through automated AI category classification and departmental dispatch, to worker resolution verification with before/after visual proof.

### Key Highlights
- **Citizen Engagement**: Photo upload with GPS geotagging and citizen-side resolution sign-off.
- **AI-Assisted Triage**: Automated departmental classification with confidence scoring.
- **Role-Based Workspaces**: Tailored user interfaces for Citizens, Department Heads, Field Workers, and City Admins.
- **Geospatial Intelligence**: Leaflet-powered CARTO dark map with sector polygon boundaries, priority markers, and real-time density heatmaps.
- **Cross-Department Coordination**: Integrated sequencing pipeline for multi-agency issues (e.g., water leaks causing road subsidence).

---

## 👥 Stakeholder Role Workflows

```
┌─────────────┐       ┌──────────────────────┐       ┌──────────────────┐       ┌─────────────────┐
│   Citizen   │ ───▶  │   Department Head    │ ───▶  │   Field Worker   │ ───▶  │     Citizen     │
│ Report with │       │ Triage, prioritize & │       │ Execute on-site, │       │ Two-way closing │
│ Photo + GPS │       │   allot to worker    │       │ post after-photo │       │  verification   │
└─────────────┘       └──────────────────────┘       └──────────────────┘       └─────────────────┘
                                ▲
                                │ City-wide KPIs & Heatmaps
                      ┌──────────────────┐
                      │    City Admin    │
                      └──────────────────┘
```

| Role | Route | Description |
| :--- | :--- | :--- |
| **Citizen** | `/citizen`, `/citizen/report`, `/citizen/$id` | File civic complaints with photo evidence, area/GPS tags, view live 6-stage timeline tracker, and verify resolution. |
| **Department Head** | `/head` | Manage departmental backlog, allot tasks to area workers, and coordinate cross-departmental escalations. |
| **Field Worker** | `/worker` | Field-optimized mobile view to receive tickets, update work status, upload "before/after" photos, and resolve tasks. |
| **City Administrator** | `/admin` | Executive command center with city-wide KPIs, department resolution rates, and aggregated issue heatmaps. |
| **Public Transparency** | `/dashboard` | Citizen-accessible metrics showing resolution velocity, area statistics, and open issue density. |

---

## 🚀 Issue Lifecycle Architecture

Each reported civic issue traverses a deterministic 6-phase state machine:

```
[ submitted ] ──▶ [ received ] ──▶ [ assigned ] ──▶ [ in_progress ] ──▶ [ resolved ] ──▶ [ verified ]
  Photo + GPS      Routed to dept     Worker assigned     Work underway     Worker proof     Citizen confirms
```

1. **`submitted`**: Complaint filed with photo and geolocation; AI analyzes image and suggests primary department.
2. **`received`**: Automatically logged into the municipal database and routed to departmental inbox.
3. **`assigned`**: Department head assigns issue to a dedicated zonal field worker (`W-xxx`).
4. **`in_progress`**: Field worker initiates on-site inspection and repair.
5. **`resolved`**: Field worker completes repair and uploads photographic completion proof (`afterPhoto`).
6. **`verified`**: Reporting citizen reviews proof and confirms resolution (or reopens if unsatisfied).

---

## 🛠️ Technology Stack

- **Core & Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Application Server / SSR**: [TanStack Start](https://tanstack.com/start)
- **Routing Engine**: [TanStack Router](https://tanstack.com/router) (file-based routing, type-safe navigation)
- **Styling & Design System**: [Tailwind CSS v4](https://tailwindcss.com/) with OKLCH data-dense color tokens and custom HUD dot-grid backgrounds
- **Mapping & Spatial Analytics**: [Leaflet](https://leafletjs.com/) + [React-Leaflet](https://react-leaflet.js.org/) + `leaflet.heat` with CARTO Dark basemaps
- **Component Primitives**: [Radix UI](https://www.radix-ui.com/) primitives + [Lucide React](https://lucide.dev/) icons
- **State Store**: Reactive in-memory singleton external store with `useSyncExternalStore` and `localStorage` session synchronization
- **Deployment**: [Cloudflare Workers / Pages](https://developers.cloudflare.com/pages/) (`@cloudflare/vite-plugin`, `wrangler.jsonc`)

---

## 📁 Repository Structure

```
citysolution/
├── src/
│   ├── components/            # UI & Geospatial Component Library
│   │   ├── ui/                # Radix UI and primitives
│   │   ├── Heatmap.tsx        # Dynamic canvas heatmap component
│   │   ├── MapClient.tsx      # Client-side dynamic Leaflet loader
│   │   ├── MapView.tsx        # Leaflet interactive map with polygons & heat layers
│   │   ├── Shell.tsx          # Master navigation shell, header, and user bar
│   │   └── StatusBadge.tsx    # Standardized status chips & priority dots
│   ├── lib/
│   │   ├── mock-data.ts       # Departments, workers, areas, seed issues
│   │   ├── store.ts           # Global issue state store & session manager
│   │   └── utils.ts           # Styling & utility helpers
│   ├── routes/                # TanStack Router File-Based Routes
│   │   ├── __root.tsx         # HTML root document & global metadata
│   │   ├── index.tsx          # Landing portal & quick role launchpad
│   │   ├── login.tsx          # Role switcher & demo authentication
│   │   ├── admin.tsx          # Admin city-wide oversight & heatmaps
│   │   ├── head.tsx           # Department head allotment & cross-dept queue
│   │   ├── worker.tsx         # Field worker task execution & proof upload
│   │   ├── dashboard.tsx      # Public transparency dashboard
│   │   ├── citizen.index.tsx  # Citizen dashboard & ticket list
│   │   ├── citizen.report.tsx # Citizen issue reporting with photo/GPS/AI
│   │   └── citizen.$id.tsx    # Live issue tracking timeline & citizen review
│   ├── styles/
│   │   └── leaflet-overrides.css # Custom dark theme styling for Leaflet controls
│   ├── routeTree.gen.ts       # Auto-generated TanStack route tree
│   ├── router.tsx             # TanStack router setup
│   └── styles.css             # Tailwind v4 theme, OKLCH tokens, & UI utilities
├── package.json               # Dependencies and scripts
├── tsconfig.json              # TypeScript compilation configuration
├── vite.config.ts             # Vite bundler configuration
└── wrangler.jsonc             # Cloudflare Pages/Worker deployment config
```

---

## ⚡ Quickstart Guide

### 1. Prerequisites
Ensure you have installed:
- [Node.js](https://nodejs.org/) (v18.0.0 or later)
- Package manager: [Bun](https://bun.sh/) *(recommended)* or [npm](https://www.npmjs.com/) / [pnpm](https://pnpm.io/)

### 2. Installation
Clone the repository and install dependencies:

```bash
# Clone the repository
git clone <repo-url>
cd citysolution

# Install dependencies with Bun
bun install

# OR with npm
npm install
```

### 3. Launch Development Server
Start the local Vite development server:

```bash
# Using Bun
bun dev

# OR using npm
npm run dev
```

The application will be live at `http://localhost:3000` (or `http://localhost:5173`).

### 4. Build for Production
To generate a production-ready client/server bundle:

```bash
# Using Bun
bun run build

# OR using npm
npm run build
```

---

## 🧪 Testing the Roles in Demo Mode

The UI includes a quick-login switcher at `/login` with pre-configured personas:

1. **Citizen (`/login` ➔ Select Citizen)**:
   - Go to `/citizen/report`.
   - Upload any photo to test the mock AI category detection (e.g., Road Pothole, Water Supply, Drainage).
   - Click "Capture GPS" or pick a sector (e.g., *Sector 7*, *MG Road*).
   - Submit the issue and monitor its interactive timeline at `/citizen/CIV-XXXX`.

2. **Department Head (`/login` ➔ Select Department Head ➔ e.g., Roads)**:
   - Navigate to `/head`.
   - Inspect unallocated tickets under the **Queue** tab.
   - Click a worker button (`W-204 · MG Road`) to assign the ticket.
   - Switch to the **Cross-dept** tab to review multi-department coordination issues.

3. **Field Worker (`/login` ➔ Select Worker ➔ e.g., W-204)**:
   - Navigate to `/worker`.
   - View assigned tasks in the "To do" column.
   - Click **Start work** to advance status to `in_progress`.
   - Click **Mark resolved + after photo** to complete the ticket.

4. **Administrator (`/login` ➔ Select Admin)**:
   - Navigate to `/admin` to inspect real-time departmental resolution percentages and the interactive city-wide heatmap.

---

## 🎨 UI & Design System Tokens

The ITTS interface uses a sleek, high-contrast, data-dense console design engineered for operations rooms and field tablets:

| Token | OKLCH Value | Purpose |
| :--- | :--- | :--- |
| `--background` | `oklch(0.18 0.02 250)` | Deep slate-navy matte background |
| `--surface` | `oklch(0.22 0.025 250)` | Elevated container panels and cards |
| `--primary` | `oklch(0.78 0.16 200)` | Cyan accent for active elements and links |
| `--accent` | `oklch(0.82 0.17 75)` | Warm amber for AI triage & highlights |
| `--destructive`| `oklch(0.65 0.22 25)` | High priority alert indicator |
| `--success` | `oklch(0.72 0.18 150)` | Resolution & verification status |
| `--font-mono` | `JetBrains Mono` | Ticket IDs, coordinates, timestamps, and KPIs |

---

## ☁️ Deployment

### Cloudflare Pages / Workers
This project is configured out-of-the-box for edge deployment via `@cloudflare/vite-plugin` and `wrangler.jsonc`:

```bash
# Preview build locally with Cloudflare Wrangler
npx wrangler pages dev

# Deploy to Cloudflare
npx wrangler pages deploy
```

---

## 📄 License
Internal prototype for municipal civic operations and citizen issue tracking. All rights reserved.
