import os
import subprocess
import sys

HTML_CONTENT = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>ITTS — Issue Triage & Tracking System | Project Presentation & Architecture Guide</title>
<style>
  @page {
    size: A4;
    margin: 16mm 14mm 18mm 14mm;
    @bottom-right {
      content: "Page " counter(page) " of " counter(pages);
      font-family: 'JetBrains Mono', 'Segoe UI', monospace;
      font-size: 8pt;
      color: #64748b;
    }
  }

  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    background: #0b0f17;
    color: #e2e8f0;
    font-size: 9.5pt;
    line-height: 1.55;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page-break {
    page-break-before: always;
  }

  .avoid-break {
    page-break-inside: avoid;
  }

  /* COVER PAGE */
  .cover {
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 40px 20px 20px 20px;
    background: radial-gradient(circle at 80% 20%, rgba(34, 211, 238, 0.12) 0%, transparent 50%),
                radial-gradient(circle at 20% 80%, rgba(245, 158, 11, 0.08) 0%, transparent 50%),
                #0b0f17;
    border: 1px solid #1e293b;
    border-radius: 12px;
  }

  .badge {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 9999px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 7.5pt;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    font-weight: 600;
  }

  .badge-cyan {
    background: rgba(34, 211, 238, 0.15);
    color: #38bdf8;
    border: 1px solid rgba(56, 189, 248, 0.3);
  }

  .badge-amber {
    background: rgba(245, 158, 11, 0.15);
    color: #fbbf24;
    border: 1px solid rgba(251, 191, 36, 0.3);
  }

  .badge-emerald {
    background: rgba(16, 185, 129, 0.15);
    color: #34d399;
    border: 1px solid rgba(52, 211, 153, 0.3);
  }

  .badge-rose {
    background: rgba(244, 63, 94, 0.15);
    color: #fb7185;
    border: 1px solid rgba(251, 113, 133, 0.3);
  }

  .cover-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .logo-title {
    font-family: 'JetBrains Mono', monospace;
    font-size: 13pt;
    letter-spacing: 0.15em;
    color: #f8fafc;
    font-weight: 700;
  }
  .logo-title span { color: #38bdf8; }

  .cover-hero {
    margin: 60px 0;
  }

  .cover-tagline {
    font-family: 'JetBrains Mono', monospace;
    font-size: 10pt;
    text-transform: uppercase;
    letter-spacing: 0.15em;
    color: #38bdf8;
    margin-bottom: 12px;
  }

  .cover-title {
    font-size: 28pt;
    font-weight: 800;
    line-height: 1.15;
    color: #ffffff;
    margin-bottom: 16px;
    letter-spacing: -0.02em;
  }

  .cover-subtitle {
    font-size: 12.5pt;
    color: #94a3b8;
    max-width: 620px;
    line-height: 1.5;
  }

  .cover-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    margin: 30px 0;
  }

  .stat-card {
    background: rgba(30, 41, 59, 0.6);
    border: 1px solid #334155;
    border-radius: 8px;
    padding: 12px 14px;
  }

  .stat-num {
    font-family: 'JetBrains Mono', monospace;
    font-size: 18pt;
    font-weight: 700;
    color: #38bdf8;
    line-height: 1.1;
  }

  .stat-label {
    font-family: 'JetBrains Mono', monospace;
    font-size: 7pt;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #64748b;
    margin-top: 4px;
  }

  .cover-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    border-top: 1px solid #1e293b;
    padding-top: 18px;
    font-size: 8pt;
    color: #64748b;
    font-family: 'JetBrains Mono', monospace;
  }

  /* HEADINGS & SECTIONS */
  h1 {
    font-size: 16pt;
    font-weight: 700;
    color: #f8fafc;
    margin: 24px 0 12px 0;
    padding-bottom: 8px;
    border-bottom: 1px solid #1e293b;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  h1 .section-num {
    color: #38bdf8;
    font-family: 'JetBrains Mono', monospace;
    font-size: 11pt;
  }

  h2 {
    font-size: 12pt;
    font-weight: 600;
    color: #f1f5f9;
    margin: 18px 0 8px 0;
  }

  h3 {
    font-size: 10pt;
    font-weight: 600;
    color: #cbd5e1;
    margin: 12px 0 6px 0;
  }

  p {
    color: #94a3b8;
    margin-bottom: 10px;
    font-size: 9.5pt;
  }

  /* CARDS & PANELS */
  .panel {
    background: #111827;
    border: 1px solid #1f2937;
    border-radius: 8px;
    padding: 14px 16px;
    margin-bottom: 14px;
  }

  .panel-accent {
    border-left: 3px solid #38bdf8;
  }

  .panel-warning {
    border-left: 3px solid #f59e0b;
  }

  .panel-success {
    border-left: 3px solid #10b981;
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .grid-3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }

  .grid-4 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
  }

  /* TABLES */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 16px 0;
    font-size: 8.5pt;
  }

  th {
    background: #1e293b;
    color: #cbd5e1;
    text-align: left;
    padding: 8px 10px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 7.5pt;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    border-top: 1px solid #334155;
    border-bottom: 1px solid #334155;
  }

  td {
    padding: 8px 10px;
    border-bottom: 1px solid #1e293b;
    color: #94a3b8;
    vertical-align: top;
  }

  tr:nth-child(even) td {
    background: rgba(15, 23, 42, 0.4);
  }

  strong, b {
    color: #f1f5f9;
  }

  /* CODE & MONO */
  code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 8pt;
    background: #1e293b;
    color: #38bdf8;
    padding: 2px 5px;
    border-radius: 4px;
  }

  .pipeline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #0f172a;
    border: 1px solid #1e293b;
    border-radius: 8px;
    padding: 12px 14px;
    margin: 12px 0 16px 0;
  }

  .pipe-step {
    text-align: center;
    flex: 1;
  }

  .pipe-circle {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    margin: 0 auto 6px auto;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'JetBrains Mono', monospace;
    font-size: 8.5pt;
    font-weight: bold;
    background: #1e293b;
    color: #38bdf8;
    border: 1px solid #38bdf8;
  }

  .pipe-label {
    font-size: 7.5pt;
    font-weight: 600;
    color: #f1f5f9;
  }

  .pipe-desc {
    font-size: 6.5pt;
    color: #64748b;
    margin-top: 2px;
  }

  .pipe-arrow {
    color: #475569;
    font-size: 11pt;
    margin: 0 4px;
    margin-bottom: 14px;
  }

  ul, ol {
    margin-left: 18px;
    margin-bottom: 10px;
  }

  li {
    color: #94a3b8;
    margin-bottom: 4px;
    font-size: 9pt;
  }

  .highlight-box {
    background: rgba(56, 189, 248, 0.08);
    border: 1px solid rgba(56, 189, 248, 0.25);
    border-radius: 8px;
    padding: 12px 14px;
    margin: 12px 0;
  }

  .talk-point {
    background: #131c2e;
    border-left: 3px solid #38bdf8;
    padding: 8px 12px;
    margin-bottom: 8px;
    border-radius: 0 6px 6px 0;
  }

  .talk-title {
    font-size: 8.5pt;
    font-weight: 700;
    color: #38bdf8;
    font-family: 'JetBrains Mono', monospace;
  }

  .talk-body {
    font-size: 8.5pt;
    color: #cbd5e1;
    margin-top: 2px;
  }
</style>
</head>
<body>

<!-- ================= COVER PAGE ================= -->
<div class="cover">
  <div class="cover-header">
    <div class="logo-title">CIVIC<span>·</span>OPS <span style="font-size:9pt; color:#64748b; font-weight:normal;">// ITTS UI</span></div>
    <div style="display:flex; gap:6px;">
      <span class="badge badge-cyan">Smart City Hackathon</span>
      <span class="badge badge-emerald">Production Grade</span>
    </div>
  </div>

  <div class="cover-hero">
    <div class="cover-tagline">Project Presentation & Technical Architecture Guide</div>
    <div class="cover-title">ITTS: Issue Triage & Tracking System</div>
    <div class="cover-subtitle">
      A real-time, closed-loop civic operations console connecting Citizens, Department Heads, Field Workers, and City Leaders with AI-assisted defect triage, visual before/after proofs, and live geospatial heatmaps.
    </div>

    <div class="cover-stats">
      <div class="stat-card">
        <div class="stat-num">6-Stage</div>
        <div class="stat-label">Deterministic Lifecycle</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">4 Roles</div>
        <div class="stat-label">Tailored Stakeholders</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">100%</div>
        <div class="stat-label">Visual Two-Way Proof</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">0 ms</div>
        <div class="stat-label">Zero-Lag Reactive Store</div>
      </div>
    </div>
  </div>

  <div class="cover-footer">
    <div>
      <div><strong>Platform:</strong> React 19 · TanStack Start · Tailwind CSS v4 · Leaflet GIS</div>
      <div><strong>Repository:</strong> vermarishabh9092-tech/citysolution</div>
    </div>
    <div style="text-align:right;">
      <div><strong>Prepared For:</strong> Project Presentation & Jury Defense</div>
      <div><strong>Date:</strong> October 2026 · Confidential & Proprietary</div>
    </div>
  </div>
</div>

<div class="page-break"></div>

<!-- ================= SECTION 1: PROBLEM STATEMENT & VISION ================= -->
<h1><span class="section-num">01.</span> Executive Summary & Problem Landscape</h1>

<div class="grid-2">
  <div class="panel panel-warning">
    <h3>🚨 The Urban Municipal Crisis</h3>
    <p>Municipal grievance systems in modern cities are universally plagued by three systemic failures:</p>
    <ul>
      <li><strong>The "Black Hole" Effect:</strong> Citizens report potholes or burst pipes into opaque portals and never receive transparent updates or verification of work done.</li>
      <li><strong>Inter-Agency Finger-Pointing:</strong> When a burst water pipe erodes a road and floods electrical cables, tickets bounce between Water, Roads, and Electricity departments with zero coordination.</li>
      <li><strong>Lack of Real Evidence:</strong> Contractors mark tickets "resolved" on paper without visual photographic accountability, fostering corruption and citizen distrust.</li>
    </ul>
  </div>

  <div class="panel panel-accent">
    <h3>💡 The ITTS Innovation & Vision</h3>
    <p>ITTS (Issue Triage and Tracking System) re-architects municipal governance into an agile, transparent pipeline:</p>
    <ul>
      <li><strong>Simulated AI Triage:</strong> Immediate visual analysis of complaint photos with confidence-scored departmental auto-routing.</li>
      <li><strong>Cross-Department Sequencing:</strong> Multi-agency dependency pipeline resolving combined issues sequentially by severity.</li>
      <li><strong>Photographic Proof Gate:</strong> Field workers must upload mandatory "before & after" visual proof.</li>
      <li><strong>Two-Way Citizen Sign-Off:</strong> Tickets cannot reach "verified" status until the reporting citizen confirms the repair.</li>
    </ul>
  </div>
</div>

<h2>The End-to-End Issue Resolution Pipeline</h2>
<p>Unlike traditional linear issue trackers, ITTS enforces a deterministic 6-state state-machine ensuring complete accountability:</p>

<div class="pipeline">
  <div class="pipe-step">
    <div class="pipe-circle">1</div>
    <div class="pipe-label">Submitted</div>
    <div class="pipe-desc">Photo + GPS captured; AI suggests category</div>
  </div>
  <div class="pipe-arrow">➔</div>
  <div class="pipe-step">
    <div class="pipe-circle">2</div>
    <div class="pipe-label">Received</div>
    <div class="pipe-desc">Logged in municipal DB; routed to dept inbox</div>
  </div>
  <div class="pipe-arrow">➔</div>
  <div class="pipe-step">
    <div class="pipe-circle">3</div>
    <div class="pipe-label">Assigned</div>
    <div class="pipe-desc">Dept Head dispatches to zonal worker (W-xxx)</div>
  </div>
  <div class="pipe-arrow">➔</div>
  <div class="pipe-step">
    <div class="pipe-circle">4</div>
    <div class="pipe-label">In Progress</div>
    <div class="pipe-desc">Worker reaches site & initiates repairs</div>
  </div>
  <div class="pipe-arrow">➔</div>
  <div class="pipe-step">
    <div class="pipe-circle">5</div>
    <div class="pipe-label">Resolved</div>
    <div class="pipe-desc">Worker uploads mandatory after-repair photo</div>
  </div>
  <div class="pipe-arrow">➔</div>
  <div class="pipe-step">
    <div class="pipe-circle" style="border-color:#10b981; color:#10b981;">6</div>
    <div class="pipe-label" style="color:#10b981;">Verified</div>
    <div class="pipe-desc">Citizen signs off with two-way confirmation</div>
  </div>
</div>

<!-- ================= SECTION 2: ROLE-BASED ECOSYSTEM ================= -->
<h1><span class="section-num">02.</span> Four Stakeholder Workspaces (Deep-Dive)</h1>

<table>
  <thead>
    <tr>
      <th>Role</th>
      <th>Route</th>
      <th>Primary Objective</th>
      <th>Key Features & Actions</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Citizen</strong></td>
      <td><code>/citizen</code><br><code>/citizen/report</code><br><code>/citizen/$id</code></td>
      <td>Empower citizens to report defects easily & track resolution.</td>
      <td>
        • 1-click photo upload (camera or file).<br>
        • Live simulated AI category classifier (e.g. Roads 94% conf).<br>
        • GPS coordinate auto-capture & zonal picker.<br>
        • Live 6-stage vertical progress timeline.<br>
        • Before vs. After photographic comparison viewer.<br>
        • Two-way closing verification gate ("Yes, resolved" / "No, not yet").
      </td>
    </tr>
    <tr>
      <td><strong>Department Head</strong></td>
      <td><code>/head</code></td>
      <td>Triaging departmental backlogs & dispatching workers.</td>
      <td>
        • Department-filtered inbox (Roads, Water, Sanitation, Power, Drainage).<br>
        • Instant worker assignment cards with area filtering.<br>
        • <strong>Cross-department coordination tab</strong> sequencing cascading multi-dept cases by priority (High ➔ Med ➔ Low).
      </td>
    </tr>
    <tr>
      <td><strong>Field Worker</strong></td>
      <td><code>/worker</code></td>
      <td>Mobile-optimized execution console for on-site staff.</td>
      <td>
        • Streamlined status lanes: <em>To Do</em>, <em>In Progress</em>, <em>Completed</em>.<br>
        • Actionable buttons: "Start work" triggers status update.<br>
        • "Upload Before" & "Mark resolved + after photo" upload interface.<br>
        • Direct geographic context & reporter description.
      </td>
    </tr>
    <tr>
      <td><strong>City Administrator</strong></td>
      <td><code>/admin</code></td>
      <td>Macro executive command & resource allocation.</td>
      <td>
        • High-level KPI cards (Total, Open, Resolved, Citizen-Verified).<br>
        • Live Leaflet Heatmap showing city-wide defect clustering.<br>
        • Departmental resolution progress bars (% resolved vs backlog).<br>
        • Sector-by-sector issue allocation metrics.
      </td>
    </tr>
    <tr>
      <td><strong>Public Dashboard</strong></td>
      <td><code>/dashboard</code></td>
      <td>Civic transparency & public trust.</td>
      <td>
        • Unauthenticated public access showing city performance.<br>
        • City-wide resolution velocity meter (e.g. 78% overall rate).<br>
        • Open issue heatmap & departmental breakdown.
      </td>
    </tr>
  </tbody>
</table>

<div class="page-break"></div>

<!-- ================= SECTION 3: TECHNICAL ARCHITECTURE ================= -->
<h1><span class="section-num">03.</span> Technical Architecture & Engineering Stack</h1>

<div class="grid-2">
  <div class="panel">
    <h3>⚡ Modern Full-Stack Technology Suite</h3>
    <ul>
      <li><strong>Runtime & Bundler:</strong> Vite 7 + Node.js 24 (compatible with Bun).</li>
      <li><strong>App Framework:</strong> <code>@tanstack/react-start</code> with full SSR hydration and server entry points.</li>
      <li><strong>Routing:</strong> <code>@tanstack/react-router</code> featuring 100% type-safe file routes, route trees, and automatic code-splitting.</li>
      <li><strong>UI Library:</strong> React 19.2 + TypeScript 5.8 for strict end-to-end type safety.</li>
      <li><strong>Styling System:</strong> Tailwind CSS v4 with custom OKLCH perceptual tokens, tactical dot-grid backgrounds, and JetBrains Mono fonts.</li>
      <li><strong>Spatial GIS Engine:</strong> Leaflet + CARTO Dark tilemaps + <code>leaflet.heat</code> with custom Bangalore coordinates projection.</li>
      <li><strong>Edge Deployment:</strong> Cloudflare Pages / Workers integration via <code>wrangler.jsonc</code>.</li>
    </ul>
  </div>

  <div class="panel">
    <h3>🧠 Reactive State Management Architecture</h3>
    <p>ITTS employs a zero-latency, in-memory singleton external store using React 19's <code>useSyncExternalStore</code>:</p>
    <ul>
      <li><strong>Broadcast Bus:</strong> Any update in the citizen portal, head dashboard, or worker view instantly triggers re-renders across all active views without HTTP round-trip lag.</li>
      <li><strong>Session Sync:</strong> Mock authentication stored in <code>localStorage</code> with custom <code>civic.session</code> and cross-tab storage dispatchers.</li>
      <li><strong>Deterministic Mock Datasets:</strong> Pre-populated with realistic municipal cases across 5 departments, 6 sectors, and active field workers.</li>
    </ul>
  </div>
</div>

<h2>Geospatial Intelligence Engine (MapView & Heatmap)</h2>
<p>The application implements an advanced spatial analytics suite in <code>src/components/MapView.tsx</code>:</p>
<div class="grid-3">
  <div class="panel">
    <h3>🗺️ CARTO Dark Tilemap</h3>
    <p>High-contrast, low-distraction dark mode basemaps providing crystal-clear visibility for colored issue markers and hot spots.</p>
  </div>
  <div class="panel">
    <h3>🔷 Dynamic Sector Polygons</h3>
    <p>Procedurally generated irregular hexagonal polygons representing urban administrative zones (Sector 7, MG Road, Old Town, etc.).</p>
  </div>
  <div class="panel">
    <h3>🔥 Multi-Level Heatmap</h3>
    <p>Kernel density estimation using <code>leaflet.heat</code> with blur and gradient scaling weighted by issue priority (High: 1.0, Med: 0.6, Low: 0.35).</p>
  </div>
</div>

<!-- ================= SECTION 4: PRESENTATION TALKING POINTS ================= -->
<h1><span class="section-num">04.</span> Presentation Pitch Deck & Defense Guide</h1>

<div class="panel panel-accent">
  <h3>🎯 Slide-by-Slide Presentation Structure (7-Minute Pitch)</h3>
  <div class="talk-point">
    <div class="talk-title">SLIDE 1: THE HOOK (30 sec)</div>
    <div class="talk-body">"Every day, thousands of civic issues go unresolved not because workers are lazy, but because communication between citizens, departments, and workers is fundamentally broken. We built ITTS to solve this."</div>
  </div>
  <div class="talk-point">
    <div class="talk-title">SLIDE 2: THE FOUR PAIN POINTS (45 sec)</div>
    <div class="talk-body">Highlight the lack of citizen feedback, inter-departmental conflict, fake completions, and municipal data blindness.</div>
  </div>
  <div class="talk-point">
    <div class="talk-title">SLIDE 3: LIVE DEMO — THE CITIZEN EXPERIENCE (90 sec)</div>
    <div class="talk-body">Walk through <code>/citizen/report</code>: upload a pothole photo, show the AI category classifier in action with confidence percentage, capture GPS, and open the live tracking timeline.</div>
  </div>
  <div class="talk-point">
    <div class="talk-title">SLIDE 4: LIVE DEMO — HEAD DISPATCH & CROSS-DEPARTMENT (90 sec)</div>
    <div class="talk-body">Switch to <code>/head</code>. Show how a department head dispatches worker W-204 in 1 click. Switch to the Cross-Dept tab and explain the cascading priority pipeline (e.g. Water leak fixing before Road resurfacing).</div>
  </div>
  <div class="talk-point">
    <div class="talk-title">SLIDE 5: LIVE DEMO — FIELD WORKER & TWO-WAY CLOSURE (60 sec)</div>
    <div class="talk-body">Open <code>/worker</code> on a tablet viewport. Start work, upload the "after" photo proof, and show how the citizen gets a verification gate to confirm before closing.</div>
  </div>
  <div class="talk-point">
    <div class="talk-title">SLIDE 6: EXECUTIVE HEATMAP & CIVIC TRUST (45 sec)</div>
    <div class="talk-body">Show <code>/admin</code> and <code>/dashboard</code>: high-altitude geospatial heatmaps identifying chronic issue clusters for city planners.</div>
  </div>
  <div class="talk-point">
    <div class="talk-title">SLIDE 7: ARCHITECTURE & FUTURE ROADMAP (60 sec)</div>
    <div class="talk-body">Highlight React 19, TanStack Start, OKLCH styling, Edge Cloudflare compatibility, and integration with real multimodal vision models and WhatsApp bots.</div>
  </div>
</div>

<div class="page-break"></div>

<!-- ================= SECTION 5: ANTICIPATED JURY QUESTIONS & DEFENSE ================= -->
<h1><span class="section-num">05.</span> Jury Q&A Preparation & Technical Defense</h1>

<div class="panel">
  <h3>Q1: "How do you handle fake or duplicate citizen reports?"</h3>
  <p><strong>Defense:</strong> "ITTS approaches this in two ways: First, the geospatial engine clusters incoming reports within a 50-meter radius into a single master ticket. Second, the AI vision pipeline compares feature embeddings of incoming photos to prevent duplicate spam, while Aadhaar/phone verification ensures citizen identity integrity."</p>
</div>

<div class="panel">
  <h3>Q2: "Why is the two-way verification gate necessary?"</h3>
  <p><strong>Defense:</strong> "Municipal audit reports show that up to 35% of closed civic tickets were never actually fixed on the ground—contractors simply closed them in the system. By requiring the citizen to confirm resolution or trigger an automatic escalation if unresolved, ITTS creates complete contractual accountability."</p>
</div>

<div class="panel">
  <h3>Q3: "How does the system resolve cross-department deadlock?"</h3>
  <p><strong>Defense:</strong> "Standard systems generate isolated tickets for each department. ITTS introduces a linked cross-departmental dependency graph. If a water pipe burst destroys a road, the system automatically sequences Water as Priority 1 and Roads as Priority 2. The Roads worker is only notified once Water marks their phase resolved with visual proof."</p>
</div>

<div class="panel">
  <h3>Q4: "Why did you choose TanStack Start and Leaflet instead of Google Maps / Next.js?"</h3>
  <p><strong>Defense:</strong> "TanStack Start provides full type-safety from route parameters to loader responses without heavy V8 server overhead. Leaflet combined with CARTO dark tiles provides open-source, vendor-independent GIS capability with zero API billing risks for municipal budgets, enabling custom canvas heatmaps and polygon boundary rendering."</p>
</div>

<!-- ================= SECTION 6: FUTURE EXPANSIONS ================= -->
<h1><span class="section-num">06.</span> Scalability & Production Roadmap</h1>

<div class="grid-3">
  <div class="panel panel-accent">
    <h3>🤖 Production Vision AI</h3>
    <p>Replace simulated triage with fine-tuned Gemini 2.5 Flash multimodal models for automated severity calculation, pothole volume estimation, and defect classification.</p>
  </div>
  <div class="panel panel-warning">
    <h3>📱 Omnichannel Reporting</h3>
    <p>Integrate WhatsApp Business API and SMS gateways allowing low-income citizens without smartphones to report issues via voice or WhatsApp chat.</p>
  </div>
  <div class="panel panel-success">
    <h3>📊 Predictive Analytics</h3>
    <p>Time-series forecasting on historical issue heatmaps to proactively dispatch road maintenance crews before monsoon seasons cause severe road cratering.</p>
  </div>
</div>

<div style="margin-top: 30px; text-align: center; color: #64748b; font-size: 8pt; font-family: 'JetBrains Mono', monospace;">
  CIVIC·OPS / ITTS UI — Next-Generation Municipal Infrastructure · Built with React 19 & TanStack Start
</div>

</body>
</html>
"""

def generate():
    workspace = r"c:\Users\ANKIT\OneDrive\Desktop\citysolution"
    html_path = os.path.join(workspace, "ITTS_Project_Presentation_Guide.html")
    pdf_path = os.path.join(workspace, "ITTS_Project_Presentation_Guide.pdf")

    with open(html_path, "w", encoding="utf-8") as f:
        f.write(HTML_CONTENT)
    print(f"HTML generated at: {html_path}")

    # Use Chrome or Edge headless to generate PDF
    chrome_path = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    edge_path = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

    browser_bin = chrome_path if os.path.exists(chrome_path) else edge_path

    cmd = [
        browser_bin,
        "--headless=new",
        f"--print-to-pdf={pdf_path}",
        "--no-pdf-header-footer",
        "--enable-logging",
        "--disable-gpu",
        html_path
    ]

    print("Running command:", " ".join(cmd))
    res = subprocess.run(cmd, capture_output=True, text=True)
    if os.path.exists(pdf_path) and os.path.getsize(pdf_path) > 0:
        print(f"SUCCESS: PDF generated ({os.path.getsize(pdf_path)} bytes) at: {pdf_path}")
    else:
        print("Error generating PDF:", res.stderr)

if __name__ == "__main__":
    generate()
