import { useCallback, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AREAS, CATEGORY_META, type Category, type Project } from "../data/mock";
import { inr } from "../lib/format";
import { StatusBadge } from "./ui";
import { Icon } from "./icons";

// A stylised, fully theme-aware vector map of Bengaluru.
// Not geographically exact — a legible, Google-Maps-inspired abstraction.

const CITY_OUTLINE =
  "M470,52 C560,40 640,78 690,150 C740,210 800,250 860,310 C930,380 950,470 930,560 C912,646 850,700 800,760 C750,822 700,880 620,910 C540,940 460,930 390,890 C310,845 240,800 185,730 C130,660 100,580 110,500 C122,415 160,350 220,300 C280,250 330,210 360,150 C390,95 410,60 470,52 Z";

const ORR =
  "M470,140 C580,120 680,190 730,280 C790,380 820,480 780,580 C740,690 650,760 540,790 C430,820 320,780 250,700 C185,620 160,520 190,420 C222,315 330,170 470,140 Z";

const ROADS: string[] = [
  "M470,52 L470,470",            // Bellary Rd (north)
  "M470,470 L870,428",           // Old Madras / Whitefield corridor
  "M470,470 L640,912",           // Hosur Rd (SE)
  "M470,470 L120,640",           // Mysore Rd (SW)
  "M470,470 L180,240",           // Tumkur Rd (NW)
  "M470,470 L760,700",           // Sarjapur Rd
  "M470,470 L840,300",           // Hennur–Bagalur
  "M250,700 L540,790",           // NICE corridor hint
  "M400,382 L622,452",           // CBD cross
];

const LAKES: { cx: number; cy: number; rx: number; ry: number; name?: string }[] = [
  { cx: 566, cy: 448, rx: 16, ry: 11, name: "Ulsoor Lake" },
  { cx: 692, cy: 622, rx: 30, ry: 18, name: "Bellandur Lake" },
  { cx: 806, cy: 640, rx: 20, ry: 12, name: "Varthur Lake" },
  { cx: 468, cy: 232, rx: 15, ry: 10, name: "Hebbal Lake" },
  { cx: 556, cy: 660, rx: 12, ry: 8 },
  { cx: 396, cy: 356, rx: 9, ry: 7 },
  { cx: 636, cy: 250, rx: 10, ry: 7 },
];

export interface MapFilters {
  categories: Set<Category>;
}

export function BengaluruMap({
  projects,
  height = "h-[480px]",
  compact = false,
  selectedId,
  onSelect,
  userLocation,
}: {
  projects: Project[];
  height?: string;
  compact?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  userLocation?: { x: number; y: number; name: string } | null;
}) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const dragging = useRef<{ px: number; py: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const activeId = hoverId ?? selectedId ?? null;
  const active = useMemo(
    () => projects.find((p) => p.id === activeId) ?? null,
    [projects, activeId],
  );

  const zoom = useCallback((dir: 1 | -1) => {
    setView((v) => {
      const k = Math.min(3.2, Math.max(1, v.k * (dir === 1 ? 1.35 : 1 / 1.35)));
      if (k === 1) return { x: 0, y: 0, k: 1 };
      return { ...v, k };
    });
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (compact) return;
    dragging.current = { px: e.clientX, py: e.clientY };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || compact) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scale = 1000 / rect.width / view.k;
    setView((v) => ({
      ...v,
      x: clampPan(v.x - (e.clientX - dragging.current!.px) * scale, v.k),
      y: clampPan(v.y - (e.clientY - dragging.current!.py) * scale, v.k),
    }));
    dragging.current = { px: e.clientX, py: e.clientY };
  };
  const onPointerUp = () => (dragging.current = null);

  const vb = `${view.x + 500 - 500 / view.k} ${view.y + 500 - 500 / view.k} ${1000 / view.k} ${1000 / view.k}`;

  return (
    <div className={`relative w-full overflow-hidden ${height} select-none`}>
      <svg
        ref={svgRef}
        viewBox={vb}
        className="h-full w-full touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        role="img"
        aria-label="Map of Bengaluru showing public project locations"
      >
        <defs>
          <radialGradient id="cityFill" cx="50%" cy="42%" r="70%">
            <stop offset="0%" className="[stop-color:#ffffff] dark:[stop-color:#131829]" />
            <stop offset="100%" className="[stop-color:#eef1f6] dark:[stop-color:#0e1220]" />
          </radialGradient>
        </defs>

        {/* City mass */}
        <path
          d={CITY_OUTLINE}
          fill="url(#cityFill)"
          className="stroke-ink-200 dark:stroke-ink-800"
          strokeWidth="2"
        />

        {/* Ward texture: faint grid inside city */}
        <g className="stroke-ink-200/60 dark:stroke-ink-800/60" strokeWidth="0.7">
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`h${i}`} x1="130" x2="920" y1={150 + i * 90} y2={150 + i * 90} />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`v${i}`} x1={160 + i * 90} x2={160 + i * 90} y1="90" y2="920" />
          ))}
        </g>

        {/* Roads */}
        <g className="stroke-ink-300 dark:stroke-ink-700" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55">
          {ROADS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g className="stroke-white dark:stroke-ink-900" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.8" strokeDasharray="10 12">
          {ROADS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>

        {/* Outer ring road */}
        <path
          d={ORR}
          fill="none"
          className="stroke-royal-400/50 dark:stroke-royal-500/40"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Lakes */}
        {LAKES.map((l, i) => (
          <ellipse
            key={i}
            cx={l.cx}
            cy={l.cy}
            rx={l.rx}
            ry={l.ry}
            className="fill-sky-200/80 stroke-sky-300 dark:fill-sky-400/15 dark:stroke-sky-400/30"
            strokeWidth="1.5"
          />
        ))}

        {/* Area labels */}
        {!compact &&
          AREAS.map((a) => (
            <text
              key={a.name}
              x={a.x}
              y={a.y - 16}
              textAnchor="middle"
              className="fill-ink-400 dark:fill-ink-500 pointer-events-none"
              style={{ fontSize: 13 / Math.sqrt(view.k), fontWeight: 600, letterSpacing: "0.04em" }}
            >
              {a.name.toUpperCase()}
            </text>
          ))}

        {/* User location */}
        {userLocation && (
          <g>
            <circle cx={userLocation.x} cy={userLocation.y} r="22" className="fill-royal-500/15" />
            <circle cx={userLocation.x} cy={userLocation.y} r="7" className="fill-royal-600 stroke-white dark:stroke-ink-950" strokeWidth="2.5" />
          </g>
        )}

        {/* Project pins */}
        {projects.map((p) => {
          const meta = CATEGORY_META[p.category];
          const isActive = p.id === activeId;
          const r = compact ? 5.5 : 6.5;
          return (
            <g
              key={p.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoverId(p.id)}
              onMouseLeave={() => setHoverId(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(p.id === selectedId ? null : p.id);
              }}
            >
              {(p.status === "In Progress" || isActive) && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r + 2}
                  fill={meta.mapColor}
                  className="animate-pin-pulse"
                  style={{ transformOrigin: `${p.x}px ${p.y}px` }}
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? r + 2.5 : r}
                fill={meta.mapColor}
                className="stroke-white dark:stroke-ink-950 transition-all duration-200"
                strokeWidth={isActive ? 3 : 2}
              />
              {p.riskFlags.length > 0 && (
                <circle cx={p.x + r} cy={p.y - r} r="3.4" className="fill-red-500 stroke-white dark:stroke-ink-950" strokeWidth="1.2" />
              )}
            </g>
          );
        })}
      </svg>

      {/* Zoom controls */}
      {!compact && (
        <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-xl glass-strong shadow-soft">
          <button
            aria-label="Zoom in"
            onClick={() => zoom(1)}
            className="flex h-9 w-9 items-center justify-center text-lg font-semibold text-ink-600 dark:text-ink-300 hover:bg-ink-100/70 dark:hover:bg-ink-800/70"
          >
            +
          </button>
          <div className="h-px bg-ink-200 dark:bg-ink-700" />
          <button
            aria-label="Zoom out"
            onClick={() => zoom(-1)}
            className="flex h-9 w-9 items-center justify-center text-lg font-semibold text-ink-600 dark:text-ink-300 hover:bg-ink-100/70 dark:hover:bg-ink-800/70"
          >
            −
          </button>
        </div>
      )}

      {/* Popup card */}
      {active && (
        <div
          className="absolute z-10 w-72 animate-scale-in"
          style={{
            left: `clamp(8px, calc(${((active.x - (view.x + 500 - 500 / view.k)) / (1000 / view.k)) * 100}% - 144px), calc(100% - 296px))`,
            top: `clamp(8px, calc(${((active.y - (view.y + 500 - 500 / view.k)) / (1000 / view.k)) * 100}% - 10px), calc(100% - 190px))`,
          }}
        >
          <div className="glass-strong rounded-2xl p-4 shadow-pop">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: CATEGORY_META[active.category].color }}>
                  {active.category} · {active.deptShort}
                </p>
                <h4 className="mt-1 text-[14px] font-bold leading-snug text-ink-900 dark:text-white">
                  {active.name}
                </h4>
              </div>
              <span className="shrink-0 rounded-lg bg-ink-900 px-2 py-1 text-[13px] font-bold text-white dark:bg-white dark:text-ink-900 tabular-nums">
                {inr(active.budgetL)}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <StatusBadge status={active.status} delayed={active.delayed} />
              <span className="text-[12px] text-ink-500 dark:text-ink-400">Ward {active.ward}</span>
            </div>
            <Link
              to={`/project/${active.id}`}
              className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-royal-600 py-2 text-[13px] font-semibold text-white transition hover:bg-royal-700"
            >
              View money trail <Icon name="arrowRight" size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* Attribution-style corner tag */}
      <div className="pointer-events-none absolute bottom-2 left-3 text-[10px] font-medium text-ink-400 dark:text-ink-600">
        Stylised civic map · not to scale
      </div>
    </div>
  );
}

function clampPan(v: number, k: number) {
  const limit = 500 - 500 / k;
  return Math.max(-limit, Math.min(limit, v));
}
