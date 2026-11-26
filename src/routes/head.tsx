import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { useIssues, useSession, issuesStore } from "@/lib/store";
import { DEPARTMENTS, WORKERS, AREAS, type Department, type DepartmentTask } from "@/lib/mock-data";
import { StatusBadge, PriorityDot, TaskStatusBadge } from "@/components/StatusBadge";
import { useState } from "react";
import { ArrowRight, Layers, CheckCircle2, AlertTriangle, Clock, ArrowUpRight, ShieldCheck, ChevronRight, Bell } from "lucide-react";

export const Route = createFileRoute("/head")({
  head: () => ({ meta: [{ title: "Department Head — Civic·Ops" }] }),
  component: HeadDashboard,
});

function HeadDashboard() {
  const session = useSession();
  const issues = useIssues();
  const [filterArea, setFilterArea] = useState<string>("all");
  const [tab, setTab] = useState<"queue" | "cross">("queue");
  const [verificationRemarks, setVerificationRemarks] = useState<Record<string, string>>({});
  const [rejectRemarks, setRejectRemarks] = useState<Record<string, string>>({});
  const [rejectingFor, setRejectingFor] = useState<string | null>(null);

  const dept = (session?.department ?? "roads") as Department;
  const deptLabel = DEPARTMENTS.find((d) => d.id === dept)?.label ?? dept;

  // Filter issues belonging to or involving this department
  const departmentIssues = issues.filter((i) => i.departments.includes(dept));
  const filtered = filterArea === "all" ? departmentIssues : departmentIssues.filter((i) => i.area === filterArea);

  // Classify tickets based on the department's task state
  // 1. Ready for allotment: active for this dept but no worker assigned yet
  const inbox = filtered.filter((i) => {
    if (!i.departmentTasks || i.departmentTasks.length === 0) {
      return (i.status === "submitted" || i.status === "received") && i.primaryDepartment === dept;
    }
    const myTask = i.departmentTasks.find((t) => t.department === dept);
    return myTask && myTask.status === "ACTIVE";
  });

  // 2. Active work: assigned or in progress with a worker
  const activeTasks = filtered.filter((i) => {
    if (!i.departmentTasks || i.departmentTasks.length === 0) {
      return (i.status === "assigned" || i.status === "in_progress") && i.primaryDepartment === dept;
    }
    const myTask = i.departmentTasks.find((t) => t.department === dept);
    return myTask && (myTask.status === "ASSIGNED" || myTask.status === "IN_PROGRESS");
  });

  // 3. Awaiting Department Head Verification: worker finished work, uploaded proof, needs sign-off to handover
  const awaitingVerification = filtered.filter((i) => {
    if (!i.departmentTasks || i.departmentTasks.length === 0) {
      return false;
    }
    const myTask = i.departmentTasks.find((t) => t.department === dept);
    return myTask && myTask.status === "WORK_COMPLETED";
  });

  // 4. Queued: In pipeline for this department, but waiting for prior department
  const queuedTasks = filtered.filter((i) => {
    if (!i.departmentTasks || i.departmentTasks.length === 0) return false;
    const myTask = i.departmentTasks.find((t) => t.department === dept);
    return myTask && myTask.status === "QUEUED";
  });

  const cross = issues.filter((i) => i.departments.length > 1);
  const myWorkers = WORKERS.filter((w) => w.department === dept);

  // Allot worker to task
  const allot = (issueId: string, workerId: string) => {
    issuesStore.assignDepartmentWorker(issueId, dept, workerId, session?.name ?? deptLabel);
  };

  // Verify and handover to next sequential department
  const verifyAndHandover = (issueId: string) => {
    const remarks = verificationRemarks[issueId] || "Work inspected and approved on-site";
    issuesStore.verifyAndHandoverTask(issueId, dept, session?.name ?? deptLabel, remarks);
  };

  // Reject / Block task
  const rejectTask = (issueId: string) => {
    const remarks = rejectRemarks[issueId];
    if (!remarks) {
      alert("Remarks are mandatory when rejecting or blocking a task");
      return;
    }
    issuesStore.rejectOrBlockTask(issueId, dept, "REJECTED", remarks, session?.name ?? deptLabel);
    setRejectingFor(null);
  };

  // Active handover notification count
  const newHandoverCount = inbox.filter((i) => i.departmentTasks && i.departmentTasks.find((t) => t.department === dept)?.status === "ACTIVE").length;

  return (
    <Shell
      title={`${deptLabel} · Head Console`}
      subtitle="Sequential Multi-Department Triage & Handover Engine. Allot work, review evidence, and advance queue."
      nav={[
        { to: "/head", label: "Department Queue" },
        { to: "/dashboard", label: "City stats" },
      ]}
    >
      {/* Real-time Handover Alert Banner */}
      {newHandoverCount > 0 && (
        <div className="mb-4 panel p-3 bg-primary/10 border-primary/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary animate-bounce" />
            <span className="text-xs font-medium text-foreground">
              <strong className="text-primary">{newHandoverCount} Handover Task(s) Active:</strong> Prior department has completed their phase and passed responsibility to {deptLabel}.
            </span>
          </div>
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-primary text-primary-foreground font-bold">Action Required</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex gap-1 panel p-1">
          <button
            onClick={() => setTab("queue")}
            className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-wider font-semibold ${tab === "queue" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            My Queue ({inbox.length + awaitingVerification.length + activeTasks.length})
          </button>
          <button
            onClick={() => setTab("cross")}
            className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-wider font-semibold ${tab === "cross" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Cross-Dept Sequential Pipeline ({cross.length})
          </button>
        </div>
        <select
          value={filterArea}
          onChange={(e) => setFilterArea(e.target.value)}
          className="bg-surface border border-border rounded px-3 py-1.5 text-xs font-medium"
        >
          <option value="all">All areas</option>
          {AREAS.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>

      {tab === "queue" ? (
        <div className="space-y-6">
          {/* 1. Evidence Verification & Handover (Highest Attention) */}
          {awaitingVerification.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-accent" />
                <span className="text-xs font-mono uppercase tracking-widest font-bold text-accent">
                  Awaiting Evidence Verification & Handover ({awaitingVerification.length})
                </span>
              </div>
              <div className="grid gap-3">
                {awaitingVerification.map((i) => {
                  const myTask = i.departmentTasks?.find((t) => t.department === dept);
                  const myIndex = i.departmentTasks?.findIndex((t) => t.department === dept) ?? 0;
                  const nextTask = i.departmentTasks && i.departmentTasks[myIndex + 1];

                  return (
                    <div key={i.id} className="panel p-4 border-accent/40 bg-surface space-y-3">
                      <Row issue={i} />

                      {/* Evidence review box */}
                      <div className="grid sm:grid-cols-2 gap-3 p-3 rounded bg-surface-elevated border border-border">
                        <div>
                          <div className="label-meta mb-1">Before photo</div>
                          <div className="aspect-video rounded bg-muted overflow-hidden grid place-items-center">
                            {myTask?.beforePhoto || i.beforePhoto ? (
                              <img src={myTask?.beforePhoto || i.beforePhoto} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span>📷</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="label-meta mb-1">After-work proof (Uploaded by Worker)</div>
                          <div className="aspect-video rounded bg-success/10 border border-success/30 overflow-hidden grid place-items-center">
                            {myTask?.afterPhoto || i.afterPhoto ? (
                              <img src={myTask?.afterPhoto || i.afterPhoto} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span>✨</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {myTask?.workerNotes && (
                        <div className="text-xs bg-muted/60 p-2.5 rounded border border-border">
                          <span className="font-semibold text-foreground">Worker Notes:</span> {myTask.workerNotes}
                        </div>
                      )}

                      {/* Verification / Rejection Controls */}
                      <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-3">
                        <div className="flex-1 min-w-[240px]">
                          <input
                            type="text"
                            placeholder="Optional verification remarks / sign-off notes..."
                            value={verificationRemarks[i.id] || ""}
                            onChange={(e) => setVerificationRemarks({ ...verificationRemarks, [i.id]: e.target.value })}
                            className="w-full bg-surface border border-border rounded px-3 py-1.5 text-xs outline-none focus:border-primary"
                          />
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => verifyAndHandover(i.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-success text-success-foreground text-xs font-mono uppercase tracking-wider font-bold hover:opacity-90"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {nextTask ? `Verify & Handover to ${DEPARTMENTS.find((d) => d.id === nextTask.department)?.label} →` : "Verify & Handover to Citizen →"}
                          </button>

                          <button
                            onClick={() => setRejectingFor(rejectingFor === i.id ? null : i.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-destructive/40 text-destructive text-xs font-mono uppercase tracking-wider hover:bg-destructive/10"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" /> Reject / Block
                          </button>
                        </div>
                      </div>

                      {rejectingFor === i.id && (
                        <div className="p-3 rounded bg-destructive/10 border border-destructive/30 space-y-2">
                          <div className="label-meta text-destructive font-bold">Mandatory rejection remarks:</div>
                          <input
                            type="text"
                            placeholder="Explain why work is incomplete or blocked..."
                            value={rejectRemarks[i.id] || ""}
                            onChange={(e) => setRejectRemarks({ ...rejectRemarks, [i.id]: e.target.value })}
                            className="w-full bg-surface border border-destructive/40 rounded px-3 py-1.5 text-xs text-foreground"
                          />
                          <div className="flex justify-end gap-2">
                            <button onClick={() => setRejectingFor(null)} className="px-2.5 py-1 text-xs text-muted-foreground">Cancel</button>
                            <button onClick={() => rejectTask(i.id)} className="px-3 py-1 rounded bg-destructive text-destructive-foreground text-xs font-mono uppercase font-bold">Confirm Reject</button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Active Inbox & Ongoing Work */}
          <div className="grid lg:grid-cols-2 gap-4">
            <Section title={`Actionable Inbox · Allot to Worker (${inbox.length})`} empty="Inbox empty">
              {inbox.map((i) => {
                const myTask = i.departmentTasks?.find((t) => t.department === dept);
                const priorTasks = i.departmentTasks?.filter((t) => t.priorityRank < (myTask?.priorityRank ?? 99)) ?? [];

                return (
                  <div key={i.id} className="panel p-3 border-primary/30">
                    <Row issue={i} />

                    {/* Prior Department Completion Evidence if this was a handover */}
                    {priorTasks.length > 0 && (
                      <div className="mt-2.5 p-2 rounded bg-surface-elevated border border-border text-[11px] space-y-1">
                        <div className="label-meta text-primary font-bold">Handover context from previous department(s):</div>
                        {priorTasks.map((pt) => (
                          <div key={pt.department} className="text-muted-foreground">
                            ✓ <strong>{DEPARTMENTS.find((d) => d.id === pt.department)?.label}:</strong> {pt.headRemarks || "Verified complete"} (Worker: {pt.assignedWorkerName || pt.assignedTo})
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2 items-center">
                      <span className="label-meta">allot to:</span>
                      {myWorkers.map((w) => (
                        <button
                          key={w.id}
                          onClick={() => allot(i.id, w.id)}
                          className="text-xs px-2.5 py-1 rounded border border-border hover:border-primary/50 hover:bg-primary/10 font-medium"
                        >
                          {w.id} · {w.area}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </Section>

            <Section title={`In Progress with Worker (${activeTasks.length})`} empty="Nothing currently in progress">
              {activeTasks.map((i) => {
                const myTask = i.departmentTasks?.find((t) => t.department === dept);
                return (
                  <div key={i.id} className="panel p-3">
                    <Row issue={i} />
                    <div className="mt-2.5 flex items-center justify-between text-xs font-mono">
                      <span className="label-meta">Assigned Worker: {myTask?.assignedWorkerName || i.assignedTo || "Pending"}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-warning/15 text-warning font-semibold">Executing</span>
                    </div>
                  </div>
                );
              })}
            </Section>
          </div>

          {/* 3. Queued Upcoming (Waiting for Prior Departments) */}
          {queuedTasks.length > 0 && (
            <div className="panel p-4 bg-surface space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-mono uppercase tracking-widest font-semibold text-muted-foreground">
                  Upcoming in Sequential Queue · Waiting for Prior Department ({queuedTasks.length})
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                These complaints involve {deptLabel}, but are held in QUEUED status because higher-severity preceding tasks must complete first.
              </p>
              <div className="grid sm:grid-cols-2 gap-2 pt-2">
                {queuedTasks.map((i) => {
                  const myTask = i.departmentTasks?.find((t) => t.department === dept);
                  const activeTask = i.departmentTasks?.find((t) => t.status === "ACTIVE" || t.status === "ASSIGNED" || t.status === "IN_PROGRESS" || t.status === "WORK_COMPLETED");
                  const activeDeptLabel = DEPARTMENTS.find((d) => d.id === activeTask?.department)?.label ?? "Active Dept";

                  return (
                    <div key={i.id} className="p-2.5 rounded border border-dashed border-border bg-surface-elevated text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-muted-foreground font-semibold">{i.id}</span>
                        <TaskStatusBadge status="QUEUED" />
                      </div>
                      <div className="font-medium mt-1 truncate">{i.title}</div>
                      <div className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
                        <span>Currently with:</span>
                        <span className="font-semibold text-foreground">{activeDeptLabel}</span>
                        <span>(Rank {myTask?.priorityRank} in queue)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ================= CROSS-DEPARTMENT SEQUENTIAL PIPELINE VIEW ================= */
        <div className="space-y-4">
          <div className="panel p-4 bg-surface-elevated">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              <div className="font-semibold text-sm">Sequential Multi-Department Pipeline Overview</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Multi-agency tickets are resolved sequentially by calculated priority score. Only ONE department task is ACTIVE at a time.
            </p>
          </div>

          {cross.map((i) => {
            const tasks = i.departmentTasks || [];

            return (
              <div key={i.id} className="panel p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold">{i.id}</span>
                      <PriorityDot p={i.priority} />
                      <StatusBadge status={i.status} />
                      <span className="label-meta">{i.area}</span>
                    </div>
                    <div className="text-sm font-semibold mt-1">{i.title}</div>
                    <p className="text-xs text-muted-foreground mt-1">{i.description}</p>
                  </div>
                </div>

                {/* Sequential Department Timeline Track */}
                <div className="p-3 rounded bg-surface-elevated border border-border space-y-2">
                  <div className="label-meta text-primary font-bold">Department Queue & Execution Status:</div>
                  <div className="grid gap-2">
                    {tasks.map((t, idx) => {
                      const dInfo = DEPARTMENTS.find((x) => x.id === t.department);
                      const isTurn = t.status === "ACTIVE" || t.status === "ASSIGNED" || t.status === "IN_PROGRESS" || t.status === "WORK_COMPLETED";

                      return (
                        <div
                          key={t.department}
                          className={`p-2.5 rounded border transition flex flex-wrap items-center justify-between gap-2 ${isTurn ? "bg-primary/5 border-primary/50 shadow-sm" : "bg-surface border-border"}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-5 h-5 rounded-full text-[10px] font-mono grid place-items-center font-bold ${t.status === "COMPLETED" ? "bg-success text-success-foreground" : isTurn ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                              {idx + 1}
                            </span>
                            <div>
                              <div className="text-xs font-semibold flex items-center gap-2">
                                <span>{dInfo?.label}</span>
                                <span className="font-mono text-[10px] text-muted-foreground font-normal">Score: {t.priorityScore}</span>
                              </div>
                              {t.assignedWorkerName && (
                                <div className="text-[11px] text-muted-foreground">Worker: {t.assignedWorkerName} ({t.assignedTo})</div>
                              )}
                              {t.headRemarks && (
                                <div className="text-[11px] text-success font-medium">Verified: {t.headRemarks}</div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <TaskStatusBadge status={t.status} />
                            {/* If current user is head of this department and task is ready to verify */}
                            {t.department === dept && t.status === "WORK_COMPLETED" && (
                              <button
                                onClick={() => verifyAndHandover(i.id)}
                                className="px-2.5 py-1 rounded bg-success text-success-foreground text-[10px] font-mono uppercase font-bold"
                              >
                                Verify Handover →
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Shell>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  const arr = Array.isArray(children) ? children : [children];
  return (
    <div>
      <div className="label-meta mb-2">{title}</div>
      <div className="space-y-2">
        {arr.length === 0 ? <div className="panel p-6 text-center text-sm text-muted-foreground">{empty}</div> : children}
      </div>
    </div>
  );
}

function Row({ issue }: { issue: ReturnType<typeof useIssues>[number] }) {
  const tasks = issue.departmentTasks || [];
  return (
    <div className="flex items-start gap-3">
      <div className="h-10 w-10 rounded bg-muted overflow-hidden grid place-items-center text-xl shrink-0">
        {issue.beforePhoto?.startsWith("data:") || issue.beforePhoto?.startsWith("http") || issue.beforePhoto?.startsWith("/") ? (
          <img src={issue.beforePhoto} alt="" className="w-full h-full object-cover" />
        ) : (
          <span>{issue.beforePhoto}</span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-[10px] text-muted-foreground font-semibold">{issue.id}</span>
          <PriorityDot p={issue.priority} />
          <StatusBadge status={issue.status} />
          {tasks.length > 1 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-semibold">
              Sequential ({tasks.filter((t) => t.status === "COMPLETED").length}/{tasks.length} done)
            </span>
          )}
        </div>
        <div className="text-sm font-semibold mt-0.5 truncate">{issue.title}</div>
        <div className="label-meta">{issue.area}</div>
      </div>
    </div>
  );
}
