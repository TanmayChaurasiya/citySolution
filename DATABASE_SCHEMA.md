# Civic·Ops — ITTS Database Schema Documentation

## Database Technology
- **Engine:** PostgreSQL 18
- **ORM:** Prisma v6
- **Architecture:** Monorepo (`/server/prisma/schema.prisma`)
- **Primary Keys:** UUID v4 (`@id @default(uuid()) @db.Uuid`)
- **Soft Deletion:** Supported with anonymization of personal data (complaint histories retained for municipal audits)

---

## Entity Relationship Overview

The schema implements **21 models** organized into 5 functional domains:

```
[Users] ──────┬────▶ [Citizens] ──────▶ [Complaints] ──────┬────▶ [ComplaintImages]
              ├────▶ [DepartmentHeads]          │           ├────▶ [ComplaintDepartments]
              └────▶ [Workers]                  │           ├────▶ [ComplaintAssignments]
                                                │           ├────▶ [ComplaintStatusHistory]
[Departments] ◀─────────────────────────────────┤           ├────▶ [CitizenFeedback]
[Areas (Lucknow)] ◀─────────────────────────────┘           ├────▶ [WorkerProgressReports]
                                                            ├────▶ [DepartmentCommunication]
[CategoryDepartmentMap]                                     └────▶ [WorkerLocationHistory]
[PriorityRules]
[AuditLogs]
[Notifications]
[OTPVerifications]
[RefreshTokens]
```

---

## 1. Authentication & Stakeholder Profiles

### `users`
Central credentials and authentication table for all stakeholder roles.
- `id`: UUID (Primary Key)
- `userId`: String (Unique: Phone number for Citizens, ID for Workers e.g. `W-204`, username for Admin)
- `email`: String (Optional, Unique)
- `passwordHash`: String (Bcrypt hashed)
- `role`: Enum `UserRole` (`CITIZEN`, `DEPARTMENT_HEAD`, `WORKER`, `SUPER_ADMIN`)
- `isActive`: Boolean (Default: `true`)
- `isAnonymized`: Boolean (Default: `false`, set on account deletion)
- `createdAt`, `updatedAt`: Timestamps

### `citizens`
Citizen demographic information.
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key -> `users.id`, Cascade Delete)
- `fullName`: String
- `phone`: String (Unique, 10-digit mobile)
- `areaId`: UUID (Foreign Key -> `areas.id`, SetNull)
- `isPhoneVerified`: Boolean (Default: `false`)

### `department_heads`
Administrative heads managing departmental queues.
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key -> `users.id`, Cascade Delete)
- `departmentId`: UUID (Foreign Key -> `departments.id`, Restrict Delete)

### `workers`
Field workers executing on-site repairs.
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key -> `users.id`, Cascade Delete)
- `workerId`: String (Unique: e.g. `W-204`)
- `fullName`: String
- `departmentId`: UUID (Foreign Key -> `departments.id`, Restrict Delete)
- `areaId`: UUID (Foreign Key -> `areas.id`, SetNull)
- `isAvailable`: Boolean (Default: `true`)

---

## 2. Municipal Organizational Boundaries

### `departments`
Municipal departments responsible for civic maintenance.
- `id`: UUID (Primary Key)
- `name`: String (Unique: `roads`, `water`, `garbage`, `electricity`, `drainage`)
- `label`: String (`Roads & Potholes`, `Water Supply`, etc.)
- `color`: String (CSS / OKLCH visual token)
- `description`: String

### `areas`
Geographic wards/sectors for pilot city (Lucknow) and future cities.
- `id`: UUID (Primary Key)
- `name`: String (Unique: `Hazratganj`, `Gomti Nagar`, `Alambagh`, `Chowk`, `Indiranagar`, `Mahanagar`, `Aminabad`, `Charbagh`)
- `city`: String (`Lucknow`)
- `centroidLat`, `centroidLng`: Float (Center coordinates)
- `boundaryJson`: JSON (GeoJSON Polygon representing approximate ward boundary)

### `category_department_maps`
Editable mapping from citizen complaint category to default department.
- `id`: UUID (Primary Key)
- `category`: String (Unique: e.g. `pothole`, `water_leak`, `open_manhole`)
- `label`: String
- `defaultDepartmentId`: UUID (Foreign Key -> `departments.id`)
- `basePriorityScore`: Int (Default base score: 10–40)

---

## 3. Complaint Core & Lifecycle Management

### `complaints`
Master record for every civic defect logged.
- `id`: UUID (Primary Key)
- `complaintId`: String (Unique: Format `CIV-<YYYY>-<6-digit>`, e.g. `CIV-2026-000042`)
- `citizenId`: UUID (Foreign Key -> `citizens.id`, SetNull)
- `title`: String
- `description`: Text
- `lat`, `lng`: Float (Geotagged coordinates)
- `areaId`: UUID (Foreign Key -> `areas.id`, SetNull)
- `primaryDepartmentId`: UUID (Foreign Key -> `departments.id`, Restrict Delete)
- `status`: Enum `ComplaintStatus` (11 stages)
- `priorityBand`: Enum `PriorityBand` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
- `priorityScore`: Int (0–100 calculated score)
- `priorityBreakdown`: JSON (`{ base, nearbyCount, nearbyPoints, agePoints, safetyBonus, total }`)
- `aiCategory`: String (Suggested category from AI classification)
- `aiConfidence`: Float (0.0 to 1.0)
- `isSafetyHazard`: Boolean (Default: `false`)
- `reopenCount`: Int (Default: 0; escalates to Super Admin at ≥ 2)
- `overdueAt`: Timestamp (Calculated SLA deadline)
- `acceptedAt`: Timestamp
- `closedAt`: Timestamp

### `complaint_images`
Visual evidence photos.
- `id`: UUID (Primary Key)
- `complaintId`: UUID (Foreign Key -> `complaints.id`, Cascade Delete)
- `url`: String (File URL on local disk or Cloudinary)
- `type`: Enum `ImageType` (`BEFORE`, `AFTER`, `PROGRESS`)
- `uploadedById`: UUID (Foreign Key -> `users.id`)

### `complaint_departments`
Multi-department sequencing junction table.
- `id`: UUID (Primary Key)
- `complaintId`: UUID (Foreign Key -> `complaints.id`, Cascade Delete)
- `departmentId`: UUID (Foreign Key -> `departments.id`, Restrict Delete)
- `role`: Enum `DepartmentRole` (`PRIMARY`, `SUPPORTING`)
- `taskStatus`: Enum `DepartmentTaskStatus` (`PENDING`, `ACCEPTED`, `REJECTED`, `ASSIGNED`, `IN_PROGRESS`, `WORK_COMPLETED`, `VERIFIED`)
- `remarks`: String
- `sequenceOrder`: Int (Order of execution, e.g. 1 = Water leak repair, 2 = Road resurfacing)

### `complaint_assignments`
Task allotment to individual field workers.
- `id`: UUID (Primary Key)
- `complaintId`: UUID (Foreign Key -> `complaints.id`, Cascade Delete)
- `departmentId`: UUID (Foreign Key -> `departments.id`, Restrict Delete)
- `workerId`: UUID (Foreign Key -> `workers.id`, Restrict Delete)
- `assignedById`: UUID (Foreign Key -> `users.id`)
- `status`: Enum `AssignmentStatus` (`ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `REASSIGNED`)
- `remarks`: String
- `assignedAt`, `completedAt`: Timestamps

### `complaint_status_histories`
Immutable audit trail of all lifecycle status transitions.
- `id`: UUID (Primary Key)
- `complaintId`: UUID (Foreign Key -> `complaints.id`, Cascade Delete)
- `fromStatus`: Enum `ComplaintStatus` (Nullable)
- `toStatus`: Enum `ComplaintStatus`
- `actorId`: UUID (Foreign Key -> `users.id`)
- `remarks`: String (Mandatory on rejection)
- `createdAt`: Timestamp

### `citizen_feedbacks`
Closing verification and rating from reporting citizen.
- `id`: UUID (Primary Key)
- `complaintId`: UUID (Unique, Foreign Key -> `complaints.id`, Cascade Delete)
- `citizenId`: UUID (Foreign Key -> `citizens.id`)
- `isResolved`: Boolean (Citizen confirms YES / NO)
- `rating`: Int (1–5 stars)
- `comment`: Text
- `photoUrl`: String

---

## 4. Operational & Spatial Tracking

### `worker_location_histories`
On-duty breadcrumbs during active tasks.
- `id`: UUID (Primary Key)
- `workerId`: UUID (Foreign Key -> `workers.id`)
- `complaintId`: UUID (Foreign Key -> `complaints.id`)
- `lat`, `lng`: Float
- `recordedAt`: Timestamp

### `worker_progress_reports`
Mid-repair milestone updates with notes and images.
- `id`: UUID (Primary Key)
- `complaintId`: UUID (Foreign Key -> `complaints.id`)
- `workerId`: UUID (Foreign Key -> `workers.id`)
- `notes`: Text
- `images`: JSON (Array of photo URLs)

### `department_communications`
Inter-department message logs for cross-agency complaints.
- `id`: UUID (Primary Key)
- `complaintId`: UUID (Foreign Key -> `complaints.id`)
- `fromDepartmentId`: UUID (Foreign Key -> `departments.id`)
- `toDepartmentId`: UUID (Foreign Key -> `departments.id`)
- `senderId`: UUID (Foreign Key -> `users.id`)
- `message`: Text

---

## 5. Security, System Configuration & Auditing

### `otp_verifications`
Hashed one-time passwords for citizen registration.
- `id`: UUID (Primary Key)
- `phone`: String
- `otpHash`: String (Bcrypt hash of 6-digit OTP)
- `attempts`: Int (Max 3)
- `expiresAt`: Timestamp (10 minute expiry)
- `isVerified`: Boolean

### `refresh_tokens`
Cryptographically secure refresh token rotation table.
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key -> `users.id`, Cascade Delete)
- `tokenHash`: String (Unique)
- `expiresAt`: Timestamp (7-day validity)
- `isRevoked`: Boolean

### `priority_rules`
Admin-configurable priority scoring thresholds and multipliers.
- `id`: UUID (Primary Key)
- `category`: String (Unique)
- `baseScore`: Int (0–100)
- `modifiers`: JSON (`{ nearbyMultiplier: 5, maxNearby: 20, agePerDay: 2, maxAge: 20, safetyBonus: 20 }`)
- `isActive`: Boolean

### `audit_logs`
Immutable administrative audit record.
- `id`: UUID (Primary Key)
- `actorId`: UUID (Foreign Key -> `users.id`)
- `action`: String (e.g. `ADMIN_OVERRIDE`, `REASSIGN_WORKER`, `REJECT_COMPLAINT`)
- `entityType`: String (`Complaint`, `User`, `PriorityRule`)
- `entityId`: String
- `previousState`, `newState`: JSON
- `ipAddress`: String

### `notifications`
In-app notification inbox.
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key -> `users.id`, Cascade Delete)
- `title`, `message`: String
- `type`: Enum `NotificationType`
- `isRead`: Boolean (Default: `false`)
- `link`: String
