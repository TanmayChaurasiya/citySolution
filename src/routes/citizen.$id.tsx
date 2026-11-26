import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { useIssues, issuesStore } from "@/lib/store";
import { STATUS_LABEL, STATUS_ORDER, DEPARTMENTS, type IssueStatus } from "@/lib/mock-data";
import { StatusBadge, PriorityDot, TaskStatusBadge } from "@/components/StatusBadge";
import { Check, X, MapPin, Sparkles, Layers, ShieldCheck, Clock, AlertTriangle } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/citizen/$id")({
  head: ({ params }) => ({ meta: [{ title: `${params.id} — Track issue` }] }),
  component: TrackIssue,
  notFoundComponent: () => (
    <Shell title="Issue not found"><Link to="/citizen" className="text-primary text-sm">← Back</Link></Shell>
  ),
});

function TrackIssue() {
  const { id } = Route.useParams();
  const issues = useIssues();
  const [reopenReason, setReopenReason] = useState("");
  const [showReopenInput, setShowReopenInput] = useState(false);
  const issue = issues.find((i) => i.id === id);
  if (!issue) throw notFound();

  const tasks = issue.departmentTasks || [];
  const allTasksCompleted = tasks.length > 0 ? tasks.every((t) => t.status === "COMPLETED") : (issue.status === "resolved" || issue.status === "verified");

  const verify = (ok: boolean) => {
    if (ok) {
      issuesStore.verifyCitizenResolution(issue.id, true);
    } else {
      if (!showReopenInput) {
        setShowReopenInput(true);
        return;
      }
      issuesStore.verifyCitizenResolution(issue.id, false, undefined, reopenReason || "Citizen reported work is not satisfactory");
      setShowReopenInput(false);
    }
  };

  return (
    <Shell title={issue.title} subtitle={`${issue.id} · reported ${new Date(issue.reportedAt).toLocaleString()}`}
      nav={[{ to: "/citizen", label: "My reports" }, { to: "/citizen/report", label: "Report issue" }]}
    >
      <div className="grid lg:grid-cols-[1fr_320px] gap-4">
        <div className="space-y-4">
          {/* Reopened Banner */}
          {issue.status === "reopened" && (
            <div className="panel p-3.5 bg-destructive/10 border-destructive/40 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
              <div>
                <div className="text-xs font-bold text-destructive">Ticket Reopened by Citizen</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  This issue has been sent back to the municipal department for remedial action and re-inspection.
                </div>
              </div>
            </div>
          )}

          <div className="panel p-4">
            <div className="flex items-center gap-2 flex-wrap">
              <PriorityDot p={issue.priority} />
              <StatusBadge status={issue.status} />
              <span className="label-meta ml-auto"><MapPin className="h-3 w-3 inline mr-1" />{issue.area}</span>
            </div>
            <p className="text-sm mt-3">{issue.description}</p>
            <div className="flex gap-2 mt-3 flex-wrap">
              {issue.departments.map((d) => (
                <span key={d} className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-border bg-muted">
                  {DEPARTMENTS.find((x) => x.id === d)?.label}
                </span>
              ))}
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-accent/30 bg-accent/10 text-accent inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> ai {(issue.aiConfidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Sequential Multi-Department Pipeline Tracker */}
          {tasks.length > 0 && (
            <div className="panel p-4 bg-surface space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary" />
                  <span className="text-xs font-mono uppercase tracking-widest font-bold">
                    Sequential Multi-Department Execution Tracker
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary font-bold">
                  {tasks.filter((t) => t.status === "COMPLETED").length} of {tasks.length} Phases Done
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                This civic issue involves multiple municipal agencies. Each department operates sequentially by priority order; subsequent departments activate only upon successful inspection of prior work.
              </p>

              <div className="space-y-2 pt-1">
                {tasks.map((t, idx) => {
                  const dInfo = DEPARTMENTS.find((x) => x.id === t.department);
                  const isDone = t.status === "COMPLETED";
                  const isCurrent = t.status === "ACTIVE" || t.status === "ASSIGNED" || t.status === "IN_PROGRESS" || t.status === "WORK_COMPLETED";

                  return (
                    <div
                      key={t.department}
                      className={`p-3 rounded border transition ${isCurrent ? "bg-primary/5 border-primary/50" : isDone ? "bg-success/5 border-success/30" : "bg-surface-elevated border-border"}`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-5 h-5 rounded-full text-[10px] font-mono grid place-items-center font-bold ${isDone ? "bg-success text-success-foreground" : isCurrent ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                            {idx + 1}
                          </span>
                          <div>
                            <span className="text-xs font-semibold">{dInfo?.label}</span>
                            <span className="font-mono text-[10px] text-muted-foreground ml-2">Priority Score: {t.priorityScore}</span>
                          </div>
                        </div>

                        <TaskStatusBadge status={t.status} />
                      </div>

                      {/* Details & Handover Notes */}
                      <div className="mt-2 pl-7 text-[11px] space-y-1">
                        {t.assignedWorkerName && (
                          <div className="text-muted-foreground font-mono">Assigned Field Worker: {t.assignedWorkerName} ({t.assignedTo})</div>
                        )}
                        {t.workerNotes && (
                          <div className="text-foreground italic">Worker report: "{t.workerNotes}"</div>
                        )}
                        {t.headRemarks && (
                          <div className="text-success font-medium">✓ Department Head Sign-off: "{t.headRemarks}"</div>
                        )}
                        {t.status === "QUEUED" && (
                          <div className="text-muted-foreground flex items-center gap-1 font-mono">
                            <Clock className="h-3 w-3" /> Queued: will activate after Step {idx} is inspected and verified.
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Standard 6-Stage Timeline */}
          <div className="panel p-4">
            <div className="label-meta mb-3">overall municipal timeline</div>
            <ol className="space-y-3">
              {STATUS_ORDER.map((s, idx) => {
                const reached = STATUS_ORDER.indexOf(issue.status as any) >= idx;
                const current = issue.status === s;
                return (
                  <li key={s} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`h-6 w-6 rounded-full grid place-items-center text-[10px] font-mono ${reached ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground border border-border"}`}>
                        {idx + 1}
                      </div>
                      {idx < STATUS_ORDER.length - 1 && (
                        <div className={`w-0.5 flex-1 ${reached ? "bg-primary/50" : "bg-border"}`} style={{ minHeight: 24 }} />
                      )}
                    </div>
                    <div className="pb-3">
                      <div className={`text-sm ${current ? "font-semibold text-foreground" : reached ? "text-foreground" : "text-muted-foreground"}`}>
                        {STATUS_LABEL[s as IssueStatus]}
                      </div>
                      {s === "submitted" && reached && <div className="label-meta mt-0.5">photo received · ai classified</div>}
                      {s === "received" && reached && <div className="label-meta mt-0.5">routed to {DEPARTMENTS.find((d) => d.id === issue.primaryDepartment)?.label}</div>}
                      {s === "assigned" && reached && issue.assignedTo && <div className="label-meta mt-0.5">worker {issue.assignedTo}</div>}
                      {s === "resolved" && reached && <div className="label-meta mt-0.5">{tasks.length > 1 ? "all sequential department tasks verified" : "field worker uploaded after-photo"}</div>}
                      {s === "verified" && reached && <div className="label-meta mt-0.5">confirmed by reporting citizen</div>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Citizen Verification Gate: ONLY activated when all department tasks are verified complete! */}
          {allTasksCompleted && issue.citizenVerified === undefined && (
            <div className="panel-elevated p-4 border-warning/40 bg-surface space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-warning" />
                <div className="font-semibold text-sm">Two-Way Closing Verification Gate</div>
              </div>
              <p className="text-xs text-muted-foreground">
                All assigned municipal department tasks have been completed and verified on-site. As the reporting citizen, please confirm whether the civic defect has been fully rectified.
              </p>

              {showReopenInput && (
                <div className="space-y-1.5 p-2.5 rounded bg-destructive/10 border border-destructive/30">
                  <div className="text-xs font-semibold text-destructive">Why are you reopening this ticket?</div>
                  <input
                    type="text"
                    placeholder="Describe what is still broken or incomplete..."
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    className="w-full bg-surface border border-destructive/40 rounded px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => verify(true)} className="flex items-center gap-1.5 px-4 py-2 rounded bg-success text-success-foreground text-xs font-mono uppercase tracking-wider font-bold hover:opacity-90">
                  <Check className="h-3.5 w-3.5" /> Yes, resolved (Close Ticket)
                </button>
                <button onClick={() => verify(false)} className="flex items-center gap-1.5 px-4 py-2 rounded bg-destructive text-destructive-foreground text-xs font-mono uppercase tracking-wider font-bold hover:opacity-90">
                  <X className="h-3.5 w-3.5" /> {showReopenInput ? "Confirm Reopen" : "No, not yet (Reopen)"}
                </button>
              </div>
            </div>
          )}

          {issue.citizenVerified === true && (
            <div className="panel p-3.5 bg-success/10 border-success/30 flex items-center gap-2.5 text-xs text-success font-medium">
              <Check className="h-4 w-4 text-success shrink-0" />
              <span>You verified and closed this complaint. Thank you for making Lucknow safer and cleaner!</span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="panel p-4">
            <div className="label-meta mb-2">before</div>
            <div className="aspect-square rounded bg-muted overflow-hidden grid place-items-center">
              {issue.beforePhoto?.startsWith("data:") || issue.beforePhoto?.startsWith("http") || issue.beforePhoto?.startsWith("/") ? (
                <img src={issue.beforePhoto} alt="Before proof" className="w-full h-full object-cover" />
              ) : (
                <span className="text-6xl">{issue.beforePhoto}</span>
              )}
            </div>
          </div>
          <div className="panel p-4">
            <div className="label-meta mb-2">after</div>
            <div className="aspect-square rounded bg-muted overflow-hidden grid place-items-center">
              {issue.afterPhoto ? (
                issue.afterPhoto.startsWith("data:") || issue.afterPhoto.startsWith("http") || issue.afterPhoto.startsWith("/") ? (
                  <img src={issue.afterPhoto} alt="After proof" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-6xl">{issue.afterPhoto}</span>
                )
              ) : (
                <span className="text-xs text-muted-foreground font-mono">awaiting</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
