import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { useIssues, useSession, issuesStore } from "@/lib/store";
import { StatusBadge, PriorityDot } from "@/components/StatusBadge";
import { Camera, CheckCircle2, PlayCircle } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/worker")({
  head: () => ({ meta: [{ title: "Worker — Civic·Ops" }] }),
  component: WorkerDashboard,
});

function WorkerDashboard() {
  const session = useSession();
  const issues = useIssues();
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  const [workNotes, setWorkNotes] = useState<Record<string, string>>({});

  const mine = issues.filter((i) => i.assignedTo === session?.id);
  const todo = mine.filter((i) => i.status === "assigned");
  const inProg = mine.filter((i) => i.status === "in_progress");
  const done = mine.filter((i) => i.status === "resolved" || i.status === "verified");

  const start = (id: string, dept?: Department) => {
    if (dept) {
      issuesStore.startDepartmentWork(id, dept, session?.id ?? "Worker");
    } else {
      issuesStore.update(id, { status: "in_progress" });
    }
  };

  const handlePhotoUpload = (id: string, type: "before" | "after", file: File, dept?: Department) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      if (type === "before") {
        issuesStore.update(id, { beforePhoto: url });
      } else {
        const notes = workNotes[id] || "Work completed on-site with photographic evidence";
        if (dept) {
          issuesStore.completeDepartmentWork(id, dept, session?.id ?? "Worker", url, notes);
        } else {
          issuesStore.update(id, { status: "resolved", afterPhoto: url });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <Shell
      title={`Field Worker · ${session?.id ?? ""}`}
      subtitle={session ? `Area: ${session.area} · Department: ${session.department}` : "Your assignments"}
      nav={[{ to: "/worker", label: "My work" }]}
    >
      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        <Stat label="To do" value={todo.length} c="text-info" />
        <Stat label="In progress" value={inProg.length} c="text-warning" />
        <Stat label="Completed" value={done.length} c="text-success" />
      </div>

      <div className="space-y-3">
        {[...todo, ...inProg, ...done].map((i) => {
          const myTask = i.departmentTasks?.find((t) => t.assignedTo === session?.id || t.department === session?.department);
          const priorTasks = i.departmentTasks?.filter((t) => (myTask ? t.priorityRank < myTask.priorityRank : false)) ?? [];

          return (
            <div key={i.id} className="panel p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 rounded bg-muted overflow-hidden grid place-items-center text-2xl shrink-0">
                  {i.beforePhoto?.startsWith("data:") || i.beforePhoto?.startsWith("http") || i.beforePhoto?.startsWith("/") ? (
                    <img src={i.beforePhoto} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span>{i.beforePhoto}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[10px] text-muted-foreground font-semibold">{i.id}</span>
                    <PriorityDot p={i.priority} />
                    <StatusBadge status={i.status} />
                    {myTask && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                        Step {myTask.priorityRank} of {i.departmentTasks?.length} · {DEPARTMENTS.find((d) => d.id === myTask.department)?.label}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-semibold mt-1">{i.title}</div>
                  <div className="label-meta mt-0.5">{i.area}</div>
                  <p className="text-xs text-muted-foreground mt-1.5">{i.description}</p>
                </div>
                {i.afterPhoto && (
                  <div className="h-14 w-14 rounded bg-success/10 border border-success/30 overflow-hidden grid place-items-center text-2xl shrink-0">
                    {i.afterPhoto.startsWith("data:") || i.afterPhoto.startsWith("http") || i.afterPhoto.startsWith("/") ? (
                      <img src={i.afterPhoto} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span>{i.afterPhoto}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Handover report from previous department */}
              {priorTasks.length > 0 && (
                <div className="p-3 rounded bg-surface-elevated border border-border text-xs space-y-1.5">
                  <div className="label-meta text-primary font-bold">Previous Department Completion Handover:</div>
                  {priorTasks.map((pt) => (
                    <div key={pt.department} className="text-muted-foreground flex flex-col gap-1">
                      <div>
                        ✓ <strong>{DEPARTMENTS.find((d) => d.id === pt.department)?.label}:</strong> {pt.headRemarks || "Verified complete on-site"} (Worker: {pt.assignedWorkerName || pt.assignedTo})
                      </div>
                      {pt.workerNotes && (
                        <div className="pl-3 text-[11px] text-foreground italic border-l-2 border-primary/40">
                          "{pt.workerNotes}"
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Completion Notes Input */}
              {(i.status === "assigned" || i.status === "in_progress") && (
                <div className="pt-2">
                  <input
                    type="text"
                    placeholder="Brief notes on remedial work completed..."
                    value={workNotes[i.id] || ""}
                    onChange={(e) => setWorkNotes({ ...workNotes, [i.id]: e.target.value })}
                    className="w-full bg-surface border border-border rounded px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary mb-2"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
                {i.status === "assigned" && (
                  <button
                    onClick={() => start(i.id, myTask?.department)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-warning text-warning-foreground text-xs font-mono uppercase tracking-wider font-bold"
                  >
                    <PlayCircle className="h-3.5 w-3.5" /> Start work
                  </button>
                )}
                {(i.status === "assigned" || i.status === "in_progress") && (
                  <>
                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-border text-xs font-mono uppercase tracking-wider hover:border-primary/40 cursor-pointer">
                      <Camera className="h-3.5 w-3.5" /> Update Before Photo
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handlePhotoUpload(i.id, "before", e.target.files[0], myTask?.department)}
                      />
                    </label>
                    <label className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-success text-success-foreground text-xs font-mono uppercase tracking-wider cursor-pointer hover:opacity-90 font-bold">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete & Upload After Photo
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handlePhotoUpload(i.id, "after", e.target.files[0], myTask?.department)}
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          );
        })}
        {mine.length === 0 && (
          <div className="panel p-10 text-center text-sm text-muted-foreground">
            No assignments yet. Check back when your head allots work.
          </div>
        )}
      </div>
    </Shell>
  );
}

function Stat({ label, value, c }: { label: string; value: number; c: string }) {
  return (
    <div className="panel p-4">
      <div className="label-meta">{label}</div>
      <div className={`stat-num text-3xl mt-1 ${c}`}>{value}</div>
    </div>
  );
}
