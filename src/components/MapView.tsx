import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { type Issue, type IssueStatus, AREAS, DEPARTMENTS } from "@/lib/mock-data";

// Make L available globally on window so leaflet.heat plugin can attach cleanly
if (typeof window !== "undefined") {
  (window as unknown as { L: typeof L }).L = L;
}

// ============================================================================
// PILOT CITY: LUCKNOW, UTTAR PRADESH, INDIA
// Centroid: Hazratganj / Vidhan Sabha Marg (26.8467° N, 80.9462° E)
// ============================================================================
export const LUCKNOW_CENTER: [number, number] = [26.8467, 80.9462];

export const LUCKNOW_BBOX = {
  minLat: 26.7800,
  maxLat: 26.9200,
  minLng: 80.8700,
  maxLng: 81.0300,
};

// Accurate geographic centroids for Lucknow administrative wards
export const LUCKNOW_WARD_CENTROIDS: Record<string, [number, number]> = {
  "Hazratganj": [26.8524, 80.9442],
  "Gomti Nagar": [26.8550, 81.0000],
  "Alambagh": [26.8150, 80.9050],
  "Chowk": [26.8700, 80.9100],
  "Indiranagar": [26.8850, 80.9900],
  "Mahanagar": [26.8750, 80.9550],
  "Aminabad": [26.8450, 80.9250],
  "Charbagh": [26.8320, 80.9180],
  // Legacy aliases mapped directly to Lucknow wards
  "Sector 7": [26.8850, 80.9900],
  "Sector 12": [26.8800, 80.9850],
  "MG Road": [26.8524, 80.9442],
  "Old Town": [26.8700, 80.9100],
  "Lakeview": [26.8550, 81.0000],
  "Industrial Belt": [26.8150, 80.9050],
};

// Smart coordinate projection: handles both real GPS (26°N, 80°E) and 0..100 normalized mock coords
export function projectToLucknow(lat: number, lng: number): [number, number] {
  // If coordinates are already in Lucknow/UP GPS bounds
  if (lat >= 25 && lat <= 28 && lng >= 79 && lng <= 83) {
    return [lat, lng];
  }
  // Otherwise project 0..100 normalized coords into Lucknow Bounding Box
  const projectedLat = LUCKNOW_BBOX.minLat + ((100 - lat) / 100) * (LUCKNOW_BBOX.maxLat - LUCKNOW_BBOX.minLat);
  const projectedLng = LUCKNOW_BBOX.minLng + (lng / 100) * (LUCKNOW_BBOX.maxLng - LUCKNOW_BBOX.minLng);
  return [projectedLat, projectedLng];
}

// Generate realistic municipal ward boundary polygons around centroids
function areaPolygon(area: string): [number, number][] {
  const center = LUCKNOW_WARD_CENTROIDS[area] || LUCKNOW_CENTER;
  const seed = (Math.abs(center[0] * 1000) + Math.abs(center[1] * 100)) % 100;
  const pts: [number, number][] = [];
  const sides = 6;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + (seed * 0.1);
    const rLat = 0.009 + ((Math.sin(seed + i) + 1) / 2) * 0.004;
    const rLng = 0.012 + ((Math.cos(seed + i) + 1) / 2) * 0.005;
    pts.push([center[0] + Math.sin(a) * rLat, center[1] + Math.cos(a) * rLng]);
  }
  return pts;
}

const PRIORITY_COLOR: Record<Issue["priority"], string> = {
  high: "oklch(0.55 0.22 25)",
  medium: "oklch(0.68 0.18 70)",
  low: "oklch(0.52 0.18 230)",
};

const STATUS_CONFIG: Record<IssueStatus, { bg: string; text: string; label: string }> = {
  submitted: { bg: "rgba(2, 132, 199, 0.12)", text: "oklch(0.48 0.18 230)", label: "Submitted" },
  received: { bg: "rgba(2, 132, 199, 0.12)", text: "oklch(0.48 0.18 230)", label: "Received" },
  assigned: { bg: "rgba(217, 119, 6, 0.12)", text: "oklch(0.55 0.18 70)", label: "Assigned" },
  in_progress: { bg: "rgba(217, 119, 6, 0.16)", text: "oklch(0.55 0.18 70)", label: "In progress" },
  resolved: { bg: "rgba(16, 185, 129, 0.15)", text: "oklch(0.45 0.18 150)", label: "Resolved" },
  verified: { bg: "rgba(16, 185, 129, 0.22)", text: "oklch(0.45 0.18 150)", label: "Verified" },
  reopened: { bg: "rgba(239, 68, 68, 0.15)", text: "oklch(0.55 0.22 25)", label: "Reopened" },
};

export function MapView({
  issues,
  height = 420,
  showHeat = true,
  showAreas = true,
  fitToIssues = false,
}: {
  issues: Issue[];
  height?: number;
  showHeat?: boolean;
  showAreas?: boolean;
  fitToIssues?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);
  const heatLayerRef = useRef<L.Layer | null>(null);
  const [heatPluginReady, setHeatPluginReady] = useState(false);

  // Dynamically load leaflet.heat safely in client browser context
  useEffect(() => {
    let mounted = true;
    if (typeof window !== "undefined") {
      (window as unknown as { L: typeof L }).L = L;
      import("leaflet.heat")
        .then(() => {
          if (mounted) setHeatPluginReady(true);
        })
        .catch((err) => {
          console.warn("leaflet.heat dynamic import notice (fallback will be used):", err);
          if (mounted) setHeatPluginReady(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, []);

  const projected = useMemo(
    () => issues.map((i) => ({ issue: i, pos: projectToLucknow(i.lat, i.lng) })),
    [issues],
  );

  // Initialize map once, centered at Lucknow, UP
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if ((el as unknown as { _leaflet_id?: number })._leaflet_id) {
      delete (el as unknown as { _leaflet_id?: number })._leaflet_id;
    }

    const map = L.map(el, {
      center: LUCKNOW_CENTER,
      zoom: 13,
      zoomControl: false,
      scrollWheelZoom: true,
    });
    mapRef.current = map;

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution:
        '&copy; <a href="https://carto.com/attributions">CARTO</a> · <a href="https://www.openstreetmap.org/copyright">OSM</a> · Lucknow Pilot',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    layersGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layersGroupRef.current = null;
      heatLayerRef.current = null;
      if (el && (el as unknown as { _leaflet_id?: number })._leaflet_id) {
        delete (el as unknown as { _leaflet_id?: number })._leaflet_id;
      }
    };
  }, []);

  // Update dynamic layers (Lucknow Wards, Markers, and Zero-Error Heatmap)
  useEffect(() => {
    const map = mapRef.current;
    const group = layersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. Lucknow Administrative Ward Boundaries
    if (showAreas) {
      const uniqueWards = Array.from(new Set(AREAS.slice(0, 8))); // Primary 8 Lucknow wards
      uniqueWards.forEach((a) => {
        const poly = L.polygon(areaPolygon(a), {
          color: "oklch(0.52 0.18 230)",
          weight: 1.5,
          fillColor: "oklch(0.52 0.18 230)",
          fillOpacity: 0.08,
          dashArray: "4 4",
        });

        poly.bindPopup(`
          <div style="font-family: var(--font-sans); color: var(--color-foreground);">
            <div style="font-family: var(--font-mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.6;">Lucknow Municipal Ward</div>
            <div style="font-weight: 600; font-size: 13px;">${a}</div>
            <div style="font-size: 11px; opacity: 0.7; margin-top: 2px;">Zone: Central Pilot District</div>
          </div>
        `);
        group.addLayer(poly);
      });
    }

    // 2. Heatmap Layer with 100% Canvas-Compatible Colors (Fixes Canvas DOMException with oklch)
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    if (showHeat && issues.length > 0) {
      const heatPoints = issues.map((i) => {
        const [lat, lng] = projectToLucknow(i.lat, i.lng);
        const intensity = i.priority === "high" ? 1.0 : i.priority === "medium" ? 0.65 : 0.4;
        return [lat, lng, intensity] as [number, number, number];
      });

      const heatLayerFn = (L as unknown as { heatLayer?: (pts: unknown[], opts: unknown) => L.Layer }).heatLayer;

      if (typeof heatLayerFn === "function") {
        try {
          // Standard rgba() gradient required by Canvas 2D addColorStop
          const heat = heatLayerFn(heatPoints, {
            radius: 32,
            blur: 24,
            maxZoom: 17,
            minOpacity: 0.4,
            gradient: {
              0.0: "rgba(2, 132, 199, 0)",
              0.25: "rgba(2, 132, 199, 0.5)",
              0.5: "rgba(14, 165, 233, 0.75)",
              0.7: "rgba(234, 179, 8, 0.85)",
              0.88: "rgba(249, 115, 22, 0.95)",
              1.0: "rgba(239, 68, 68, 1.0)",
            },
          });
          heat.addTo(map);
          heatLayerRef.current = heat;
        } catch (e) {
          console.warn("Canvas heatlayer render notice, using density halos:", e);
        }
      }

      // Density halos: ensures immediate heat visibility while heatlayer initializes or as clean fallback
      heatPoints.forEach(([lat, lng, intensity]) => {
        const halo = L.circle([lat, lng], {
          radius: 380 * intensity,
          color: "transparent",
          fillColor: intensity > 0.8 ? "#ef4444" : intensity > 0.5 ? "#f59e0b" : "#0284c7",
          fillOpacity: 0.18 * intensity,
          interactive: false,
        });
        group.addLayer(halo);
      });
    }

    // 3. Issue Circle Markers
    projected.forEach(({ issue, pos }) => {
      const dept = DEPARTMENTS.find((d) => d.id === issue.primaryDepartment)?.label ?? issue.primaryDepartment;
      const st = STATUS_CONFIG[issue.status] ?? STATUS_CONFIG.submitted;
      const marker = L.circleMarker(pos, {
        radius: issue.priority === "high" ? 8 : issue.priority === "medium" ? 6 : 5,
        color: "#ffffff",
        weight: 2,
        fillColor: PRIORITY_COLOR[issue.priority],
        fillOpacity: 0.95,
      });

      marker.bindPopup(`
        <div style="min-width: 210px; font-family: var(--font-sans); color: var(--color-foreground);">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${PRIORITY_COLOR[issue.priority]};"></span>
            <span style="font-family: var(--font-mono); font-size: 10px; opacity: 0.6;">${issue.id}</span>
          </div>
          <div style="font-weight: 600; font-size: 13px; line-height: 1.3;">${issue.title}</div>
          <div style="font-size: 11px; opacity: 0.7; margin-top: 2px;">
            ${issue.area} · ${dept} · Lucknow
          </div>
          <div style="margin: 8px 0;">
            <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; background: ${st.bg}; color: ${st.text};">
              ${st.label}
            </span>
          </div>
          <a href="/citizen/${issue.id}" style="font-size: 11px; font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-primary); text-decoration: none; font-weight: 500;">
            Open issue →
          </a>
        </div>
      `);
      group.addLayer(marker);
    });

    // 4. Fit bounds if requested
    if (fitToIssues && projected.length > 0) {
      const bounds = L.latLngBounds(projected.map((p) => L.latLng(p.pos[0], p.pos[1])));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [issues, projected, showAreas, showHeat, fitToIssues, heatPluginReady]);

  return (
    <div className="relative w-full overflow-hidden rounded border border-border" style={{ height }}>
      <div
        ref={containerRef}
        style={{ height: "100%", width: "100%", background: "oklch(0.96 0.008 240)" }}
      />

      {/* Lucknow Location Header Badge */}
      <div className="absolute top-2 right-2 z-[400] panel-elevated px-2.5 py-1.5 flex items-center gap-2 text-[10px] font-mono tracking-wider pointer-events-none shadow-sm">
        <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
        <span className="font-semibold text-foreground">LUCKNOW</span>
        <span className="text-muted-foreground">26.85°N, 80.95°E</span>
      </div>

      {/* Priority Legend Overlay */}
      <div className="absolute top-2 left-2 z-[400] panel-elevated px-3 py-2 flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider pointer-events-none shadow-sm">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-destructive" /> high
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-warning" /> med
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-info" /> low
        </span>
      </div>
    </div>
  );
}
