import { useMemo, useRef, useState } from "react";
import type { Ward } from "../data/types";
import { inr } from "../lib/format";
import { pathFor, projectionFor } from "../lib/geo";

/**
 * Ward choropleth drawn in ink on paper. Shade = share of the quantity passed
 * in `value` (five quantile steps of sindoor). Wards with no records are left
 * unshaded rather than shown as zero.
 */
export function WardMap({
  wards,
  value,
  selected,
  onSelect,
  className = "h-[520px]",
  interactive = true,
  label = "Ward map of Bengaluru shaded by money paid",
}: {
  wards: Ward[];
  value: (key: string) => number | undefined;
  selected?: string | null;
  onSelect?: (key: string | null) => void;
  className?: string;
  interactive?: boolean;
  label?: string;
}) {
  const proj = useMemo(() => projectionFor(wards), [wards]);
  const paths = useMemo(() => wards.map((w) => ({ key: w.key, name: w.name, no: w.no, d: pathFor(w, proj) })), [wards, proj]);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const { breaks, shade } = useMemo(() => {
    const vals = wards.map((w) => value(w.key)).filter((v): v is number => v != null && v > 0).sort((a, b) => a - b);
    const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))] ?? 0;
    const br = [q(0.2), q(0.4), q(0.6), q(0.8)];
    return {
      breaks: br,
      shade: (v: number | undefined) => {
        if (v == null || v <= 0) return -1;
        return br.filter((b) => v > b).length; // 0..4
      },
    };
  }, [wards, value]);

  const OPAC = [0.12, 0.28, 0.46, 0.66, 0.9];
  const focus = hover ?? selected ?? null;
  const focusWard = focus ? paths.find((p) => p.key === focus) : undefined;

  const zoom = (dir: 1 | -1) =>
    setView((v) => {
      const k = Math.min(5, Math.max(1, v.k * (dir > 0 ? 1.4 : 1 / 1.4)));
      return k === 1 ? { k: 1, x: 0, y: 0 } : { ...v, k };
    });

  const vbW = proj.width / view.k;
  const vbH = proj.height / view.k;
  const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));
  const vx = clamp(proj.width / 2 - vbW / 2 + view.x, proj.width - vbW);
  const vy = clamp(proj.height / 2 - vbH / 2 + view.y, proj.height - vbH);

  if (!wards.length) {
    return (
      <div className={`grid place-items-center border border-rule ${className}`}>
        <p className="max-w-xs text-center italic text-ink3">No ward boundary file is loaded, so the map cannot be drawn. The ward list still works.</p>
      </div>
    );
  }

  return (
    <div className={`relative select-none overflow-hidden ${className}`}>
      <svg
        ref={svgRef}
        viewBox={`${vx} ${vy} ${vbW} ${vbH}`}
        className="h-full w-full touch-none"
        role="img"
        aria-label={label}
        onPointerDown={(e) => { if (interactive && view.k > 1) drag.current = { x: e.clientX, y: e.clientY }; }}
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
        {paths.map((p) => {
          const s = shade(value(p.key));
          const active = p.key === focus;
          return (
            <path
              key={p.key}
              d={p.d}
              fillRule="evenodd"
              fill={s < 0 ? "transparent" : `rgb(var(--sindoor) / ${OPAC[s]})`}
              stroke="rgb(var(--ink))"
              strokeOpacity={active ? 1 : 0.55}
              strokeWidth={active ? 2 : 0.6}
              vectorEffect="non-scaling-stroke"
              className={interactive ? "cursor-pointer" : ""}
              onMouseEnter={() => interactive && setHover(p.key)}
              onClick={() => interactive && onSelect?.(p.key === selected ? null : p.key)}
            />
          );
        })}
      </svg>

      {interactive && (
        <div className="absolute right-3 top-3 flex flex-col border border-ink bg-paper">
          <button aria-label="Zoom in" onClick={() => zoom(1)} className="grid h-9 w-9 place-items-center font-mono text-[16px] hover:bg-ink hover:text-paper">+</button>
          <button aria-label="Zoom out" onClick={() => zoom(-1)} className="grid h-9 w-9 place-items-center border-t border-ink font-mono text-[16px] hover:bg-ink hover:text-paper">−</button>
        </div>
      )}

      {focusWard && (
        <div className="pointer-events-none absolute left-3 top-3 border border-ink bg-paper px-3 py-2">
          <p className="folio">Ward {focusWard.no}</p>
          <p className="text-[17px] leading-tight">{focusWard.name}</p>
          <p className="num mt-0.5 text-[14px] text-sindoor">{value(focusWard.key) ? inr(value(focusWard.key)) : "no published records"}</p>
        </div>
      )}

      <div className="absolute bottom-3 left-3 flex items-end gap-3 bg-paper/90 px-2 py-1.5">
        <div className="flex">
          {OPAC.map((o, i) => (
            <span key={i} className="h-2.5 w-6 border-y border-l border-ink/40 last:border-r" style={{ background: `rgb(var(--sindoor) / ${o})` }} title={i === 0 ? `up to ${inr(breaks[0])}` : i === 4 ? `over ${inr(breaks[3])}` : `${inr(breaks[i - 1])} – ${inr(breaks[i])}`} />
          ))}
        </div>
        <span className="folio !text-[9px]">less → more paid</span>
      </div>
    </div>
  );
}
