export type Department = "roads" | "water" | "garbage" | "electricity" | "drainage";
export type IssueStatus = "submitted" | "received" | "assigned" | "in_progress" | "resolved" | "verified" | "reopened";
export type Role = "citizen" | "head" | "worker" | "admin";

export type DepartmentTaskStatus =
  | "QUEUED"
  | "ACTIVE"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "WORK_COMPLETED"
  | "COMPLETED"
  | "REJECTED"
  | "BLOCKED";

export type DepartmentTask = {
  department: Department;
  priorityScore: number; // 0 - 100
  priorityRank: number; // 1, 2, 3...
  status: DepartmentTaskStatus;
  assignedTo?: string; // workerId e.g. W-302
  assignedWorkerName?: string;
  beforePhoto?: string;
  afterPhoto?: string;
  workerNotes?: string;
  headRemarks?: string;
  activatedAt?: string;
  completedAt?: string;
  verifiedAt?: string;
};

export type StatusHistoryEntry = {
  status: string;
  actor: string;
  timestamp: string;
  remarks?: string;
};

export const DEPARTMENTS: { id: Department; label: string; color: string }[] = [
  { id: "roads", label: "Roads & Potholes", color: "var(--chart-2)" },
  { id: "water", label: "Water Supply", color: "var(--chart-1)" },
  { id: "garbage", label: "Garbage & Sanitation", color: "var(--chart-3)" },
  { id: "electricity", label: "Electricity", color: "var(--chart-4)" },
  { id: "drainage", label: "Drainage", color: "var(--chart-5)" },
];

export const AREAS = [
  "Hazratganj",
  "Gomti Nagar",
  "Alambagh",
  "Chowk",
  "Indiranagar",
  "Mahanagar",
  "Aminabad",
  "Charbagh",
  "Sector 7",
  "Sector 12",
  "MG Road",
  "Old Town",
  "Lakeview",
  "Industrial Belt",
];

export type Issue = {
  id: string;
  title: string;
  departments: Department[]; // multi-choice
  primaryDepartment: Department;
  departmentTasks?: DepartmentTask[]; // Sequential execution tasks!
  status: IssueStatus;
  area: string;
  lat: number; // 0-100 grid coords for our stylized map
  lng: number;
  reportedBy: string;
  reportedAt: string;
  assignedTo?: string;
  beforePhoto: string;
  afterPhoto?: string;
  citizenVerified?: boolean;
  priority: "low" | "medium" | "high";
  aiConfidence: number;
  description: string;
  statusHistory?: StatusHistoryEntry[];
};

const now = Date.now();
const ago = (h: number) => new Date(now - h * 3600_000).toISOString();

export const MOCK_ISSUES: Issue[] = [
  { id: "CIV-1042", title: "Large crater near Hazratganj bus stop", departments: ["roads"], primaryDepartment: "roads", status: "in_progress", area: "Hazratganj", lat: 26.8524, lng: 80.9442, reportedBy: "Aarav S.", reportedAt: ago(72), assignedTo: "W-204", beforePhoto: "🕳️", priority: "high", aiConfidence: 0.94, description: "Crater forming after recent rains near crossing, ~1m wide." },
  { id: "CIV-1043", title: "Overflowing garbage bin at Munshi Pulia", departments: ["garbage"], primaryDepartment: "garbage", status: "resolved", area: "Indiranagar", lat: 26.8850, lng: 80.9900, reportedBy: "Priya K.", reportedAt: ago(120), assignedTo: "W-118", beforePhoto: "🗑️", afterPhoto: "✨", citizenVerified: true, priority: "medium", aiConfidence: 0.88, description: "Bin not cleared for 4 days near market." },
  {
    id: "CIV-1044",
    title: "Burst pipe + road damage at Chowk Bazaar",
    departments: ["water", "roads"],
    primaryDepartment: "water",
    status: "assigned",
    area: "Chowk",
    lat: 26.8700,
    lng: 80.9100,
    reportedBy: "Rahul M.",
    reportedAt: ago(18),
    assignedTo: "W-302",
    beforePhoto: "💧",
    priority: "high",
    aiConfidence: 0.91,
    description: "Water leak eroding road surface. Mainline pipe must be welded and depressurized before road resurfacing can commence.",
    departmentTasks: [
      {
        department: "water",
        priorityScore: 78,
        priorityRank: 1,
        status: "ASSIGNED",
        assignedTo: "W-302",
        assignedWorkerName: "Deepa N.",
        beforePhoto: "💧",
        activatedAt: ago(18),
      },
      {
        department: "roads",
        priorityScore: 55,
        priorityRank: 2,
        status: "QUEUED",
      }
    ],
    statusHistory: [
      { status: "submitted", actor: "Rahul M. (Citizen)", timestamp: ago(18), remarks: "Reported with photos" },
      { status: "received", actor: "System Triage", timestamp: ago(17), remarks: "Auto-sequenced: 1. Water (Score 78) -> 2. Roads (Score 55)" },
      { status: "assigned", actor: "Water Head", timestamp: ago(16), remarks: "Task 1 assigned to W-302" }
    ]
  },
  { id: "CIV-1045", title: "Streetlight outage near Marine Drive", departments: ["electricity"], primaryDepartment: "electricity", status: "received", area: "Gomti Nagar", lat: 26.8550, lng: 81.0000, reportedBy: "Meera J.", reportedAt: ago(8), beforePhoto: "💡", priority: "low", aiConfidence: 0.82, description: "Three lights dark on the riverfront promenade." },
  {
    id: "CIV-1046",
    title: "Choked drain + illegal dumping near Alambagh Bus Stand",
    departments: ["drainage", "garbage"],
    primaryDepartment: "drainage",
    status: "submitted",
    area: "Alambagh",
    lat: 26.8150,
    lng: 80.9050,
    reportedBy: "Vikram R.",
    reportedAt: ago(2),
    beforePhoto: "🌊",
    priority: "medium",
    aiConfidence: 0.86,
    description: "Drain blocked with debris and waste. Drainage team must clear sediment and unblock flow, followed by sanitation clearance.",
    departmentTasks: [
      {
        department: "drainage",
        priorityScore: 68,
        priorityRank: 1,
        status: "ACTIVE",
        activatedAt: ago(2),
      },
      {
        department: "garbage",
        priorityScore: 48,
        priorityRank: 2,
        status: "QUEUED",
      }
    ],
    statusHistory: [
      { status: "submitted", actor: "Vikram R. (Citizen)", timestamp: ago(2), remarks: "Multi-department report lodged" }
    ]
  },
  { id: "CIV-1047", title: "Pothole cluster on Faizabad Road", departments: ["roads"], primaryDepartment: "roads", status: "verified", area: "Indiranagar", lat: 26.8820, lng: 80.9850, reportedBy: "Sana T.", reportedAt: ago(240), assignedTo: "W-204", beforePhoto: "🛣️", afterPhoto: "✅", citizenVerified: true, priority: "high", aiConfidence: 0.96, description: "Series of 4 potholes on main carriage-way." },
  { id: "CIV-1048", title: "Low water supply pressure in sector block", departments: ["water"], primaryDepartment: "water", status: "in_progress", area: "Gomti Nagar", lat: 26.8580, lng: 81.0050, reportedBy: "Aarav S.", reportedAt: ago(36), assignedTo: "W-302", beforePhoto: "🚰", priority: "high", aiConfidence: 0.79, description: "No drinking water pressure for 36 hours." },
  { id: "CIV-1049", title: "Waste dump on Vidhan Sabha service lane", departments: ["garbage", "roads"], primaryDepartment: "garbage", status: "resolved", area: "Hazratganj", lat: 26.8500, lng: 80.9420, reportedBy: "Priya K.", reportedAt: ago(96), assignedTo: "W-118", beforePhoto: "🚮", afterPhoto: "🧹", citizenVerified: false, priority: "medium", aiConfidence: 0.9, description: "Illegal dumping on shoulder near metro gate." },
  { id: "CIV-1050", title: "Transformer sparking near Charbagh Station", departments: ["electricity"], primaryDepartment: "electricity", status: "verified", area: "Charbagh", lat: 26.8320, lng: 80.9180, reportedBy: "Rahul M.", reportedAt: ago(180), assignedTo: "W-411", beforePhoto: "⚡", afterPhoto: "🔌", citizenVerified: true, priority: "high", aiConfidence: 0.93, description: "Sparks from transformer junction box." },
  { id: "CIV-1051", title: "Sewage overflow entering market street", departments: ["drainage"], primaryDepartment: "drainage", status: "in_progress", area: "Aminabad", lat: 26.8450, lng: 80.9250, reportedBy: "Mohd. Tariq", reportedAt: ago(12), assignedTo: "W-512", beforePhoto: "🌊", priority: "high", aiConfidence: 0.95, description: "Stormwater drain backed up into commercial street." },
  { id: "CIV-1052", title: "Missing manhole cover near Gol Chauraha", departments: ["roads", "drainage"], primaryDepartment: "roads", status: "submitted", area: "Mahanagar", lat: 26.8750, lng: 80.9550, reportedBy: "Ananya V.", reportedAt: ago(4), beforePhoto: "🕳️", priority: "high", aiConfidence: 0.92, description: "Hazardous missing manhole on active pedestrian path." },
];

export const WORKERS = [
  { id: "W-118", name: "Suresh K.", department: "garbage" as Department, area: "Sector 7" },
  { id: "W-204", name: "Anil P.", department: "roads" as Department, area: "MG Road" },
  { id: "W-302", name: "Deepa N.", department: "water" as Department, area: "Old Town" },
  { id: "W-411", name: "Rakesh V.", department: "electricity" as Department, area: "Old Town" },
  { id: "W-512", name: "Joseph A.", department: "drainage" as Department, area: "Industrial Belt" },
];

export const STATUS_LABEL: Record<IssueStatus, string> = {
  submitted: "Submitted",
  received: "Received by authority",
  assigned: "Assigned to worker",
  in_progress: "In progress",
  resolved: "Resolved by worker",
  verified: "Verified by citizen",
};

export const STATUS_ORDER: IssueStatus[] = ["submitted", "received", "assigned", "in_progress", "resolved", "verified"];
