# Civic·Ops — ITTS Development Progress Log

## Project Information
- **Project Code:** PS-A04 (Civic Issue Heatmap for Indian Cities)
- **Pilot City:** Lucknow, Uttar Pradesh
- **Started:** November 2026

---

## Phase Status Summary

| Phase | Description | Status | Verification & Evidence |
|---|---|---|---|
| **Phase 1** | Audit, Environment, Hosting Topology | ✅ COMPLETED | `docs/AUDIT.md` produced; verified Node 24.21, npm 11.19, PostgreSQL 18 running |
| **Phase 2** | Database: Prisma Schema, Migrations, Seed | 🔄 IN PROGRESS | Schema authored (21 models); seed script created (Lucknow wards + ~200 complaints); client generated |
| **Phase 3** | Backend Setup, Auth, RBAC | ⏳ PENDING | Awaiting Phase 2 completion |
| **Phase 4** | Complaint APIs & Submission | ⏳ PENDING | Scheduled |
| **Phase 5** | Department Head Dashboard Integration | ⏳ PENDING | Scheduled |
| **Phase 6** | Worker Dashboard & Task Workflow | ⏳ PENDING | Scheduled |
| **Phase 7** | Citizen Tracking, Verification, Feedback | ⏳ PENDING | Scheduled |
| **Phase 8** | GPS, Heatmap, Analytics (Recharts) | ⏳ PENDING | Scheduled |
| **Phase 9** | AI Classification & Real-Time Notifications | ⏳ PENDING | Scheduled |
| **Phase 10** | Security Review, Integration Tests & Docs | ⏳ PENDING | Scheduled |

---

## Phase 2 Detailed Log
- **2026-11-24:**
  - Initialized `/server` directory with TypeScript config and Prisma ORM v6.
  - Authored comprehensive `server/prisma/schema.prisma` with 21 entity models, UUID primary keys, explicit foreign key cascade/restrict rules, and relational indexes on status, department, area, and lat/lng coordinates.
  - Authored `server/prisma/seed.ts` featuring:
    - 8 Lucknow administrative wards with approximate polygon boundaries.
    - 5 municipal departments (`roads`, `water`, `garbage`, `electricity`, `drainage`).
    - 10 category mappings with base priority scores.
    - 8 priority calculation rules.
    - Demo users across all 4 roles (Super Admin, 5 Department Heads, 11 Field Workers, 8 Citizens).
    - 200 realistic complaints traversing all 9 lifecycle statuses with status histories and visual evidence.
  - Authored automated integrity verification test suite `server/src/tests/db.test.ts` checking unique constraint P2002, foreign key P2003, atomic multi-step transactions, and user anonymization data retention.
  - Generated Prisma Client v6.19.3.
