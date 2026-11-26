import { type IssueStatus, type DepartmentTaskStatus, STATUS_LABEL } from "@/lib/mock-data";

const styles: Record<IssueStatus, string> = {
  submitted: "bg-muted text-muted-foreground border-border",
  received: "bg-info/15 text-info border-info/30",
  assigned: "bg-info/15 text-info border-info/30",
  in_progress: "bg-warning/15 text-warning border-warning/30",
  resolved: "bg-success/15 text-success border-success/30",
  verified: "bg-success/25 text-success border-success/50",
  reopened: "bg-destructive/15 text-destructive border-destructive/40",
};

export function StatusBadge({ status }: { status: IssueStatus }) {
  const lbl = STATUS_LABEL[status] ?? status;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-mono uppercase tracking-wider ${styles[status] ?? "bg-muted text-muted-foreground border-border"}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {lbl}
    </span>
  );
}

const taskStyles: Record<DepartmentTaskStatus, { bg: string; text: string; dot: string; label: string }> = {
  ACTIVE: { bg: "bg-primary/10 border-primary/40", text: "text-primary", dot: "bg-primary animate-pulse", label: "Active" },
  ASSIGNED: { bg: "bg-info/10 border-info/40", text: "text-info", dot: "bg-info", label: "Assigned" },
  IN_PROGRESS: { bg: "bg-warning/10 border-warning/40", text: "text-warning", dot: "bg-warning animate-pulse", label: "In Progress" },
  WORK_COMPLETED: { bg: "bg-accent/15 border-accent/40", text: "text-accent", dot: "bg-accent", label: "Evidence Uploaded" },
  COMPLETED: { bg: "bg-success/10 border-success/40", text: "text-success", dot: "bg-success", label: "Completed & Verified" },
  QUEUED: { bg: "bg-muted/80 border-border", text: "text-muted-foreground", dot: "bg-muted-foreground", label: "Queued (Waiting)" },
  REJECTED: { bg: "bg-destructive/10 border-destructive/40", text: "text-destructive", dot: "bg-destructive", label: "Rejected" },
  BLOCKED: { bg: "bg-destructive/15 border-destructive/50", text: "text-destructive", dot: "bg-destructive animate-ping", label: "Blocked" },
};

export function TaskStatusBadge({ status }: { status: DepartmentTaskStatus }) {
  const cfg = taskStyles[status] ?? taskStyles.QUEUED;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-mono uppercase tracking-wider font-semibold ${cfg.bg} ${cfg.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function PriorityDot({ p }: { p: "low" | "medium" | "high" }) {
  const c = p === "high" ? "bg-destructive" : p === "medium" ? "bg-warning" : "bg-muted-foreground";
  return <span className={`h-2 w-2 rounded-full ${c}`} aria-label={`priority ${p}`} />;
}
