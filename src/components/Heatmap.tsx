import { type Issue } from "@/lib/mock-data";

// Normalizes real GPS (Lucknow bounds: ~26.8°N, ~80.9°E) or 0..100 coords into 0..100 SVG grid
function toSvgCoords(lat: number, lng: number): { x: number; y: number } {
  if (lat >= 25 && lat <= 28 && lng >= 79 && lng <= 83) {
    const x = ((lng - 80.87) / (81.03 - 80.87)) * 100;
    const y = ((26.92 - lat) / (26.92 - 26.78)) * 100;
    return {
      x: Math.max(8, Math.min(92, x)),
      y: Math.max(8, Math.min(92, y)),
    };
  }
  return { x: lng, y: lat };
}

// Stylized 100x100 Lucknow city grid with heat blobs from issue density
export function Heatmap({ issues, height = 360 }: { issues: Issue[]; height?: number }) {
  const projectedIssues = issues.map((i) => ({
    ...i,
    svgPos: toSvgCoords(i.lat, i.lng),
  }));

  return (
    <div className="relative w-full overflow-hidden rounded border border-border bg-surface" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <defs>
          {/* standard cross-browser hex/rgba heat gradient */}
          <radialGradient id="heat" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
            <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
          <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M 5 0 L 0 0 0 5" fill="none" stroke="rgba(100, 116, 139, 0.2)" strokeWidth="0.15" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="url(#grid)" />
        {/* Lucknow major arterial axes (Hazratganj - Vidhan Sabha - Gomti Riverfront) */}
        <path d="M0 35 L100 35 M0 65 L100 65 M35 0 L35 100 M65 0 L65 100" stroke="rgba(100, 116, 139, 0.25)" strokeWidth="0.5" />
        
        {/* Heat density blobs */}
        {projectedIssues.map((i) => (
          <circle
            key={i.id}
            cx={i.svgPos.x}
            cy={i.svgPos.y}
            r={i.priority === "high" ? 10 : i.priority === "medium" ? 7 : 4}
            fill="url(#heat)"
          />
        ))}

        {/* Issue centroid nodes */}
        {projectedIssues.map((i) => (
          <circle
            key={`d-${i.id}`}
            cx={i.svgPos.x}
            cy={i.svgPos.y}
            r={0.9}
            fill="#ffffff"
            stroke="#0284c7"
            strokeWidth="0.2"
          />
        ))}
      </svg>
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between label-meta">
        <span>Lucknow · Heat density of civic issues</span>
        <span>{issues.length} points</span>
      </div>
    </div>
  );
}
