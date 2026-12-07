import { useMemo, useRef, useState } from "react";
import type { MapWard } from "../data/types";
import { centroid, pathFor, projectionFor } from "../lib/geo";

/**
 * One map of Bengaluru: the 2023 ward outlines, filled by the constituency
 * (MLA area) each one belongs to. Five steps of one hue (sindoor), light to
 * dark = less to more. Hover names the neighbourhood and its constituency;
 * click selects the constituency. Always paired with a list on the page.
 */
export function AreaMap({
  wards,
  value,
  format,
  areaName,
  selected,
  highlight,
  onSelect,
  className = "h-[520px]",
  legend = "less → more",
  label = "Map of Bengaluru's 28 assembly constituencies",
  labels = false,
}: {
  wards: MapWard[];
  value: (areaId: string) => number | undefined;
  format: (v: number) => string;
  areaName: (areaId: string) => string;
  selected?: string | null;
  /** a ward key to outline, e.g. the neighbourhood the user searched for */
  highlight?: string | null;
  onSelect?: (areaId: string | null) => void;
  className?: string;
  legend?: string;
  label?: string;
  labels?: boolean;
}) {
  const proj = useMemo(() => projectionFor(wards), [wards]);
  const paths = useMemo(() => wards.map((w) => ({ ...w, d: pathFor(w, proj), c: centroid(w, proj) })), [wards, proj]);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const areaIds = useMemo(() => [...new Set(wards.map((w) => w.area).filter(Boolean) as string[])], [wards]);
  const { breaks, step } = useMemo(() => {
    const vals = areaIds.map(value).filter((v): v is number => v != null && v > 0).sort((a, b) => a - b);
    const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))] ?? 0;
    const br = [q(0.2), q(0.4), q(0.6), q(0.8)];
    return { breaks: br, step: (v: number | undefined) => (v == null || v <= 0 ? -1 : br.filter((b) => v > b).length) };
  }, [areaIds, value]);
  const OPAC = [0.12, 0.3, 0.5, 0.7, 0.92];

  // label position per constituency: mean of its ward centres
  const areaCentre = useMemo(() => {
    const acc = new Map<string, [number, number, number]>();
    for (const p of paths) if (p.area) { const a = acc.get(p.area) ?? [0, 0, 0]; acc.set(p.area, [a[0] + p.c[0], a[1] + p.c[1], a[2] + 1]); }
    return new Map([...acc].map(([k, [x, y, n]]) => [k, [x / n, y / n] as [number, number]]));
  }, [paths]);

  const hoverWard = hover ? paths.find((p) => p.key === hover) : undefined;
  const focusArea = hoverWard?.area ?? selected ?? null;

  const zoom = (dir: 1 | -1) =>
    setView((v) => {
      const k = Math.min(5, Math.max(1, v.k * (dir > 0 ? 1.4 : 1 / 1.4)));
      return k === 1 ? { k: 1, x: 0, y: 0 } : { ...v, k };
    });
  const vbW = proj.width / view.k, vbH = proj.height / view.k;
  const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));
  const vx = clamp(proj.width / 2 - vbW / 2 + view.x, proj.width - vbW);
  const vy = clamp(proj.height / 2 - vbH / 2 + view.y, proj.height - vbH);

  if (!wards.length) return <div className={`grid place-items-center border border-rule ${className}`}><p className="italic text-ink3">The map file is not available.</p></div>;

  const fillFor = (area?: string) => {
    const s = area ? step(value(area)) : -1;
    return s < 0 ? "transparent" : `rgb(var(--sindoor) / ${OPAC[s]})`;
  };

  return (
    <div className={`relative select-none overflow-hidden ${className}`}>
      <svg
        ref={svgRef}
        viewBox={`${vx} ${vy} ${vbW} ${vbH}`}
        className="h-full w-full touch-none"
        role="img"
        aria-label={label}
        onPointerDown={(e) => { if (view.k > 1) drag.current = { x: e.clientX, y: e.clientY }; }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const rect = svgRef.current?.getBoundingClientRect();
          if (!rect) return;
          const s = vbW / rect.width;
          const dx = (e.clientX - drag.current.x) * s, dy = (e.clientY - drag.current.y) * s;
          drag.current = { x: e.clientX, y: e.clientY };
          setView((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerLeave={() => { drag.current = null; setHover(null); }}
      >
        {/* fills: wards inside one constituency share a colour, so the constituency reads as one shape */}
        {paths.map((p) => (
          <path
            key={p.key}
            d={p.d}
            fillRule="evenodd"
            fill={fillFor(p.area)}
            stroke="rgb(var(--paper))"
            strokeOpacity={0.5}
            strokeWidth={0.5}
            vectorEffect="non-scaling-stroke"
            className={onSelect ? "cursor-pointer" : ""}
            onMouseEnter={() => setHover(p.key)}
            onClick={() => onSelect?.(p.area && p.area !== selected ? p.area : null)}
          />
        ))}
        {/* the focused constituency, outlined in ink */}
        {focusArea && paths.filter((p) => p.area === focusArea).map((p) => (
          <path key={`o-${p.key}`} d={p.d} fill="none" stroke="rgb(var(--ink))" strokeWidth={1.6} vectorEffect="non-scaling-stroke" pointerEvents="none" />
        ))}
        {highlight && paths.filter((p) => p.key === highlight).map((p) => (
          <path key={`h-${p.key}`} d={p.d} fill="rgb(var(--ink) / 0.25)" stroke="rgb(var(--ink))" strokeWidth={2.5} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" pointerEvents="none" />
        ))}
        {labels && [...areaCentre].map(([id, [x, y]]) => (
          <text key={id} x={x} y={y} textAnchor="middle" pointerEvents="none" className="fill-ink" style={{ font: `${15 / view.k}px var(--font-mono, monospace)`, paintOrder: "stroke", stroke: "rgb(var(--paper))", strokeWidth: 4 / view.k }}>
            {areaName(id)}
          </text>
        ))}
      </svg>

      <div className="absolute right-3 top-3 flex flex-col border border-ink bg-paper">
        <button aria-label="Zoom in" onClick={() => zoom(1)} className="grid h-9 w-9 place-items-center font-mono text-[16px] hover:bg-ink hover:text-paper">+</button>
        <button aria-label="Zoom out" onClick={() => zoom(-1)} className="grid h-9 w-9 place-items-center border-t border-ink font-mono text-[16px] hover:bg-ink hover:text-paper">−</button>
      </div>

      {(hoverWard || focusArea) && (
        <div className="pointer-events-none absolute left-3 top-3 max-w-[16rem] border border-ink bg-paper px-3 py-2">
          {hoverWard && <p className="text-[16px] leading-tight">{hoverWard.name}</p>}
          {focusArea && <p className="folio mt-0.5">{areaName(focusArea)} constituency</p>}
          {focusArea && <p className="num mt-0.5 text-[14px] text-sindoor">{value(focusArea) != null ? format(value(focusArea)!) : "no records"}</p>}
        </div>
      )}

      <div className="absolute bottom-3 left-3 flex items-end gap-3 bg-paper/90 px-2 py-1.5">
        <div className="flex">
          {OPAC.map((o, i) => (
            <span key={i} className="h-2.5 w-6 border-y border-l border-ink/40 last:border-r" style={{ background: `rgb(var(--sindoor) / ${o})` }} title={i === 0 ? `up to ${format(breaks[0])}` : i === 4 ? `over ${format(breaks[3])}` : `${format(breaks[i - 1])} – ${format(breaks[i])}`} />
          ))}
        </div>
        <span className="folio !text-[9px]">{legend}</span>
      </div>
    </div>
  );
}
