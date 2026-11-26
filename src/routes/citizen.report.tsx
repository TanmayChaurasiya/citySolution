import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { useState } from "react";
import { DEPARTMENTS, type Department, AREAS } from "@/lib/mock-data";
import { issuesStore, useSession, generateSequentialTasks } from "@/lib/store";
import { Sparkles, MapPin, Loader2, Upload, ArrowRight, Layers, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/citizen/report")({
  head: () => ({ meta: [{ title: "Report an issue — Civic·Ops" }] }),
  component: ReportIssue,
});

const EMOJI_FOR: Record<Department, string> = {
  roads: "🕳️", water: "💧", garbage: "🗑️", electricity: "💡", drainage: "🌊",
};

function ReportIssue() {
  const session = useSession();
  const navigate = useNavigate();
  const [photo, setPhoto] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [area, setArea] = useState(session?.area ?? AREAS[0]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [aiRunning, setAiRunning] = useState(false);
  const [aiResult, setAiResult] = useState<{ dept: Department; conf: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onFile = (f: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(reader.result as string);
      // mock AI detection
      setAiRunning(true);
      setTimeout(() => {
        const guess = (["roads", "water", "garbage", "electricity", "drainage"] as Department[])[
          Math.floor(Math.random() * 5)
        ];
        const conf = 0.78 + Math.random() * 0.2;
        setAiResult({ dept: guess, conf });
        setDepartments((d) => (d.includes(guess) ? d : [...d, guess]));
        setAiRunning(false);
      }, 1100);
    };
    reader.readAsDataURL(f);
  };

  const captureGps = () => {
    // Geolocation with Lucknow fallback coordinates
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          // If within Lucknow vicinity, use actual device position
          if (pos.coords.latitude >= 25 && pos.coords.latitude <= 28) {
            setCoords({ lat: Number(pos.coords.latitude.toFixed(4)), lng: Number(pos.coords.longitude.toFixed(4)) });
          } else {
            // Lucknow central default with slight realistic jitter
            setCoords({
              lat: Number((26.8467 + (Math.random() - 0.5) * 0.04).toFixed(4)),
              lng: Number((80.9462 + (Math.random() - 0.5) * 0.05).toFixed(4)),
            });
          }
        },
        () => {
          setCoords({
            lat: Number((26.8467 + (Math.random() - 0.5) * 0.04).toFixed(4)),
            lng: Number((80.9462 + (Math.random() - 0.5) * 0.05).toFixed(4)),
          });
        },
        { timeout: 1500 },
      );
    } else {
      setCoords({
        lat: Number((26.8467 + (Math.random() - 0.5) * 0.04).toFixed(4)),
        lng: Number((80.9462 + (Math.random() - 0.5) * 0.05).toFixed(4)),
      });
    }
  };

  const toggleDept = (d: Department) => {
    setDepartments((arr) => (arr.includes(d) ? arr.filter((x) => x !== d) : [...arr, d]));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!departments.length) return alert("Pick at least one category");
    setSubmitting(true);
    const id = `CIV-${Math.floor(1100 + Math.random() * 8000)}`;
    const c = coords ?? { lat: 26.8467, lng: 80.9462 };
    
    // Auto-generate prioritized sequential workflow for multi-department complaints
    const seqTasks = departments.length > 1 ? generateSequentialTasks(departments, description) : undefined;
    const primDept = seqTasks ? seqTasks[0].department : (aiResult?.dept ?? departments[0]);
    const initPriority = seqTasks && seqTasks[0].priorityScore >= 70 ? "high" : seqTasks && seqTasks[0].priorityScore >= 40 ? "medium" : "low";

    issuesStore.add({
      id,
      title: description.split("\n")[0].slice(0, 60) || "Issue reported",
      departments,
      primaryDepartment: primDept,
      departmentTasks: seqTasks,
      status: "submitted",
      area,
      lat: c.lat,
      lng: c.lng,
      reportedBy: session?.name ?? "Citizen",
      reportedAt: new Date().toISOString(),
      beforePhoto: photo || EMOJI_FOR[primDept],
      priority: initPriority,
      aiConfidence: aiResult?.conf ?? 0.85,
      description,
      statusHistory: [
        {
          status: "submitted",
          actor: session?.name ?? "Citizen",
          timestamp: new Date().toISOString(),
          remarks: seqTasks ? `Multi-department complaint lodged with ${seqTasks.length} sequential execution tasks` : "Complaint submitted",
        }
      ]
    });
    setTimeout(() => navigate({ to: "/citizen/$id", params: { id } }), 400);
  };

  const previewTasks = departments.length > 1 ? generateSequentialTasks(departments, description) : [];

  return (
    <Shell title="Report an issue" subtitle="Upload a photo, pick categories, capture location. AI suggests the most likely department."
      nav={[{ to: "/citizen", label: "My reports" }, { to: "/citizen/report", label: "Report issue" }]}
    >
      <form onSubmit={submit} className="grid lg:grid-cols-[1fr_360px] gap-4 max-w-5xl">
        <div className="space-y-4">
          <div className="panel p-4">
            <div className="label-meta mb-2">photo evidence</div>
            <label className="block border border-dashed border-border rounded-lg aspect-video bg-grid grid place-items-center cursor-pointer hover:border-primary/50 transition overflow-hidden">
              {photo ? (
                <img src={photo} alt="upload" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center">
                  <Upload className="h-6 w-6 mx-auto text-muted-foreground" />
                  <div className="text-sm mt-2">Click to upload or take a photo</div>
                  <div className="label-meta mt-1">jpg / png · max 8mb</div>
                </div>
              )}
              <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
            </label>

            {(aiRunning || aiResult) && (
              <div className="mt-3 panel-elevated p-3 flex items-center gap-3">
                {aiRunning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <div className="text-sm">AI analyzing image…</div>
                  </>
                ) : aiResult && (
                  <>
                    <Sparkles className="h-4 w-4 text-accent" />
                    <div className="text-sm">
                      Detected: <span className="font-medium capitalize">{DEPARTMENTS.find((d) => d.id === aiResult.dept)?.label}</span>
                      <span className="font-mono text-xs text-muted-foreground ml-2">conf {(aiResult.conf * 100).toFixed(0)}%</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="panel p-4">
            <div className="label-meta mb-2">description</div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Briefly describe what's wrong…"
              className="w-full bg-input border border-border rounded p-3 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel p-4">
            <div className="label-meta mb-2">categories (multi-select)</div>
            <div className="flex flex-wrap gap-2">
              {DEPARTMENTS.map((d) => {
                const active = departments.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDept(d.id)}
                    className={`px-3 py-1.5 rounded-full border text-xs transition ${active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel p-4">
            <div className="label-meta mb-2">location</div>
            <div className="flex gap-2">
              <button type="button" onClick={captureGps} className="flex items-center gap-1.5 px-3 py-2 rounded border border-border text-xs hover:border-primary/50">
                <MapPin className="h-3.5 w-3.5" /> Capture GPS
              </button>
            </div>
            <div className="mt-3">
              <div className="label-meta mb-1.5">or pick area</div>
              <select value={area} onChange={(e) => setArea(e.target.value)} className="w-full bg-input border border-border rounded p-2 text-sm">
                {AREAS.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
            {coords && (
              <div className="mt-3 font-mono text-xs text-muted-foreground">
                {coords.lat.toFixed(4)}°, {coords.lng.toFixed(4)}°
              </div>
            )}
          </div>

          {previewTasks.length > 1 && (
            <div className="panel p-4 border-primary/40 bg-surface-elevated space-y-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                <span className="text-xs font-semibold">Sequential Resolution Plan</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Ranked by severity & urgency. Tasks activate one-by-one; each verifies before next begins.
              </p>
              <div className="space-y-1.5 pt-1">
                {previewTasks.map((t, idx) => (
                  <div key={t.department} className="flex items-center justify-between text-xs p-1.5 rounded bg-surface border border-border">
                    <span className="flex items-center gap-2 font-mono">
                      <span className="w-4 h-4 rounded-full bg-primary/20 text-primary text-[10px] grid place-items-center font-bold">
                        {idx + 1}
                      </span>
                      <span>{DEPARTMENTS.find((d) => d.id === t.department)?.label}</span>
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[10px]">
                      <span className="text-muted-foreground">Score {t.priorityScore}</span>
                      {idx === 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary font-bold">1st ACTIVE</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground">QUEUED</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !photo}
            className="w-full bg-primary text-primary-foreground rounded font-mono text-xs uppercase tracking-widest py-3 hover:opacity-90 disabled:opacity-40"
          >
            {submitting ? "Submitting…" : "Submit report"}
          </button>
          {!photo && <p className="label-meta text-center">photo required</p>}
        </div>
      </form>
    </Shell>
  );
}
