import { useEffect, useState, useSyncExternalStore } from "react";
import { MOCK_ISSUES, WORKERS, DEPARTMENTS, type Issue, type Role, type Department, type DepartmentTask, STATUS_ORDER } from "./mock-data";

// ---------- Sequential Priority & Task Calculation Engine ----------
export function calculateDepartmentPriority(dept: Department, desc: string = "", isSafetyHazard?: boolean): number {
  const d = desc.toLowerCase();
  let score = 20;

  // Base by department
  if (dept === "water") score = 40;
  else if (dept === "electricity") score = 40;
  else if (dept === "drainage") score = 35;
  else if (dept === "roads") score = 30;
  else if (dept === "garbage") score = 20;

  // Severity & keyword checks
  if (dept === "water" && (d.includes("burst") || d.includes("flood") || d.includes("pressure") || d.includes("erosion"))) score += 35;
  else if (dept === "water" && (d.includes("leak") || d.includes("pipe") || d.includes("overflow"))) score += 20;

  if (dept === "electricity" && (d.includes("spark") || d.includes("wire") || d.includes("dangling") || d.includes("shock"))) score += 45;
  else if (dept === "electricity" && (d.includes("dark") || d.includes("transformer") || d.includes("outage"))) score += 20;

  if (dept === "drainage" && (d.includes("manhole") || d.includes("choked") || d.includes("sewage") || d.includes("overflow"))) score += 30;
  if (dept === "roads" && (d.includes("crater") || d.includes("subsidence") || d.includes("cave") || d.includes("pothole"))) score += 20;
  if (dept === "garbage" && (d.includes("dump") || d.includes("rotting") || d.includes("bio"))) score += 15;

  if (isSafetyHazard) score += 20;

  return Math.min(100, Math.max(10, score));
}

export function generateSequentialTasks(departments: Department[], desc: string = "", isSafetyHazard?: boolean): DepartmentTask[] {
  // 1. Calculate priority score for each department
  const scored = departments.map((dept) => ({
    dept,
    score: calculateDepartmentPriority(dept, desc, isSafetyHazard),
  }));

  // 2. Sort descending: highest priority first
  scored.sort((a, b) => b.score - a.score);

  // 3. Create sequential tasks: Task 1 ACTIVE, rest QUEUED
  return scored.map((item, index) => ({
    department: item.dept,
    priorityScore: item.score,
    priorityRank: index + 1,
    status: index === 0 ? "ACTIVE" : "QUEUED",
    activatedAt: index === 0 ? new Date().toISOString() : undefined,
  }));
}

// ---------- Issues store (in-memory, broadcasts changes) ----------
let issues: Issue[] = [...MOCK_ISSUES];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const issuesStore = {
  getAll: () => issues,
  subscribe: (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  add: (issue: Issue) => {
    // Ensure departmentTasks exist if multi-department
    if ((!issue.departmentTasks || issue.departmentTasks.length === 0) && issue.departments.length > 0) {
      issue.departmentTasks = generateSequentialTasks(issue.departments, issue.description);
      issue.primaryDepartment = issue.departmentTasks[0].department;
    }
    issues = [issue, ...issues];
    emit();
  },
  update: (id: string, patch: Partial<Issue>) => {
    issues = issues.map((i) => (i.id === id ? { ...i, ...patch } : i));
    emit();
  },
  advanceStatus: (id: string) => {
    const i = issues.find((x) => x.id === id);
    if (!i) return;
    const idx = STATUS_ORDER.indexOf(i.status);
    if (idx < STATUS_ORDER.length - 1) {
      issuesStore.update(id, { status: STATUS_ORDER[idx + 1] });
    }
  },

  // Assign worker to an active department task
  assignDepartmentWorker: (issueId: string, department: Department, workerId: string, actorName: string = "Dept Head") => {
    const i = issues.find((x) => x.id === issueId);
    if (!i) return;
    const worker = WORKERS.find((w) => w.id === workerId);
    const workerName = worker?.name ?? workerId;

    let updatedTasks = i.departmentTasks ? [...i.departmentTasks] : [];
    if (updatedTasks.length > 0) {
      updatedTasks = updatedTasks.map((t) =>
        t.department === department ? { ...t, status: "ASSIGNED", assignedTo: workerId, assignedWorkerName: workerName } : t
      );
    }

    const historyEntry = {
      status: "assigned",
      actor: `${actorName} (${department.toUpperCase()})`,
      timestamp: new Date().toISOString(),
      remarks: `Assigned task to worker ${workerId} (${workerName})`,
    };

    issuesStore.update(issueId, {
      assignedTo: workerId,
      status: "assigned",
      departmentTasks: updatedTasks,
      statusHistory: [...(i.statusHistory || []), historyEntry],
    });
  },

  // Worker starts work
  startDepartmentWork: (issueId: string, department: Department, workerId: string) => {
    const i = issues.find((x) => x.id === issueId);
    if (!i) return;

    let updatedTasks = i.departmentTasks ? [...i.departmentTasks] : [];
    if (updatedTasks.length > 0) {
      updatedTasks = updatedTasks.map((t) =>
        t.department === department ? { ...t, status: "IN_PROGRESS" } : t
      );
    }

    const historyEntry = {
      status: "in_progress",
      actor: `Worker ${workerId}`,
      timestamp: new Date().toISOString(),
      remarks: `On-site work commenced by ${workerId}`,
    };

    issuesStore.update(issueId, {
      status: "in_progress",
      departmentTasks: updatedTasks,
      statusHistory: [...(i.statusHistory || []), historyEntry],
    });
  },

  // Worker completes work and uploads after-photo proof
  completeDepartmentWork: (issueId: string, department: Department, workerId: string, afterPhoto: string, notes: string = "") => {
    const i = issues.find((x) => x.id === issueId);
    if (!i) return;

    let updatedTasks = i.departmentTasks ? [...i.departmentTasks] : [];
    if (updatedTasks.length > 0) {
      updatedTasks = updatedTasks.map((t) =>
        t.department === department
          ? {
              ...t,
              status: "WORK_COMPLETED",
              afterPhoto,
              workerNotes: notes || `Remediation completed by ${workerId}`,
              completedAt: new Date().toISOString(),
            }
          : t
      );
    }

    const historyEntry = {
      status: "work_completed",
      actor: `Worker ${workerId}`,
      timestamp: new Date().toISOString(),
      remarks: `Work finished. Proof uploaded. Awaiting Dept Head verification. ${notes ? `Notes: ${notes}` : ""}`,
    };

    issuesStore.update(issueId, {
      afterPhoto: afterPhoto || i.afterPhoto,
      departmentTasks: updatedTasks,
      statusHistory: [...(i.statusHistory || []), historyEntry],
    });
  },

  // Department Head verifies completion and handovers to next department (or citizen verification)
  verifyAndHandoverTask: (issueId: string, department: Department, verifierName: string = "Dept Head", remarks: string = "") => {
    const i = issues.find((x) => x.id === issueId);
    if (!i || !i.departmentTasks || i.departmentTasks.length === 0) {
      // Single department fallback
      issuesStore.update(issueId, { status: "resolved", citizenVerified: undefined });
      return;
    }

    const tasks = [...i.departmentTasks];
    const currentIndex = tasks.findIndex((t) => t.department === department);
    if (currentIndex === -1) return;

    // 1. Mark current task COMPLETED
    tasks[currentIndex] = {
      ...tasks[currentIndex],
      status: "COMPLETED",
      headRemarks: remarks || "Verified on-site completion proof",
      verifiedAt: new Date().toISOString(),
    };

    // 2. Find next task in queue
    const nextQueuedIndex = tasks.findIndex((t) => t.status === "QUEUED");

    if (nextQueuedIndex !== -1) {
      // Activate next department task
      tasks[nextQueuedIndex] = {
        ...tasks[nextQueuedIndex],
        status: "ACTIVE",
        activatedAt: new Date().toISOString(),
      };

      const nextDept = tasks[nextQueuedIndex].department;
      const nextDeptLabel = DEPARTMENTS.find((d) => d.id === nextDept)?.label ?? nextDept;
      const currDeptLabel = DEPARTMENTS.find((d) => d.id === department)?.label ?? department;

      const historyEntry = {
        status: "handover_active",
        actor: verifierName,
        timestamp: new Date().toISOString(),
        remarks: `[SEQUENTIAL HANDOVER] Step ${tasks[currentIndex].priorityRank} (${currDeptLabel}) VERIFIED. Step ${tasks[nextQueuedIndex].priorityRank} (${nextDeptLabel}) ACTIVATED.`,
      };

      issuesStore.update(issueId, {
        primaryDepartment: nextDept,
        assignedTo: undefined, // Next department head will assign their worker
        status: "received",
        departmentTasks: tasks,
        statusHistory: [...(i.statusHistory || []), historyEntry],
      });
    } else {
      // ALL DEPARTMENT TASKS ARE COMPLETED!
      const historyEntry = {
        status: "resolved",
        actor: verifierName,
        timestamp: new Date().toISOString(),
        remarks: `[ALL TASKS COMPLETED] All ${tasks.length} department tasks verified. Handed over to citizen for closing sign-off.`,
      };

      issuesStore.update(issueId, {
        status: "resolved", // Ready for Citizen Yes/No verification
        citizenVerified: undefined,
        departmentTasks: tasks,
        statusHistory: [...(i.statusHistory || []), historyEntry],
      });
    }
  },

  // Reject / Block task with mandatory remarks
  rejectOrBlockTask: (issueId: string, department: Department, action: "REJECTED" | "BLOCKED", remarks: string, actorName: string = "Dept Head") => {
    const i = issues.find((x) => x.id === issueId);
    if (!i) return;

    let updatedTasks = i.departmentTasks ? [...i.departmentTasks] : [];
    if (updatedTasks.length > 0) {
      updatedTasks = updatedTasks.map((t) =>
        t.department === department ? { ...t, status: action, headRemarks: remarks } : t
      );
    }

    const historyEntry = {
      status: action.toLowerCase(),
      actor: actorName,
      timestamp: new Date().toISOString(),
      remarks: `[ESCALATION - ${action}] ${remarks}`,
    };

    issuesStore.update(issueId, {
      departmentTasks: updatedTasks,
      statusHistory: [...(i.statusHistory || []), historyEntry],
    });
  },

  // Citizen verification sign-off
  verifyCitizenResolution: (issueId: string, ok: boolean, rating?: number, comment?: string) => {
    const i = issues.find((x) => x.id === issueId);
    if (!i) return;

    if (ok) {
      const historyEntry = {
        status: "verified",
        actor: `${i.reportedBy} (Citizen)`,
        timestamp: new Date().toISOString(),
        remarks: `Citizen verified resolution. Rating: ${rating || 5}★. ${comment ? `Feedback: ${comment}` : ""}`,
      };

      issuesStore.update(issueId, {
        citizenVerified: true,
        status: "verified",
        statusHistory: [...(i.statusHistory || []), historyEntry],
      });
    } else {
      // Reopened! Reactivates task 1 or primary department
      let tasks = i.departmentTasks ? [...i.departmentTasks] : [];
      if (tasks.length > 0) {
        tasks = tasks.map((t, idx) => ({
          ...t,
          status: idx === 0 ? "ACTIVE" : "QUEUED",
          completedAt: undefined,
          verifiedAt: undefined,
        }));
      }

      const historyEntry = {
        status: "reopened",
        actor: `${i.reportedBy} (Citizen)`,
        timestamp: new Date().toISOString(),
        remarks: `Citizen unsatisfied with resolution. Ticket REOPENED for department re-inspection. Reason: ${comment || "Work incomplete"}`,
      };

      issuesStore.update(issueId, {
        citizenVerified: false,
        status: "reopened",
        departmentTasks: tasks,
        primaryDepartment: tasks.length > 0 ? tasks[0].department : i.primaryDepartment,
        statusHistory: [...(i.statusHistory || []), historyEntry],
      });
    }
  },
};

export function useIssues() {
  return useSyncExternalStore(
    (cb) => {
      const u = issuesStore.subscribe(cb);
      return () => { u; };
    },
    () => issues,
    () => issues,
  );
}

// ---------- Auth (mock, localStorage) ----------
export type Session = {
  role: Role;
  name: string;
  id: string;
  department?: Department;
  area?: string;
};

const SESSION_KEY = "civic.session";

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function setSession(s: Session | null) {
  if (typeof window === "undefined") return;
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("civic.session"));
}

export function useSession() {
  const [s, setS] = useState<Session | null>(null);
  useEffect(() => {
    setS(getSession());
    const h = () => setS(getSession());
    window.addEventListener("civic.session", h);
    window.addEventListener("storage", h);
    return () => {
      window.removeEventListener("civic.session", h);
      window.removeEventListener("storage", h);
    };
  }, []);
  return s;
}
