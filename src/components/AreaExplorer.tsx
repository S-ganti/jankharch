import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES, type AreasFile, type Category, type CityFile, type MapWard } from "../data/types";
import { inr } from "../lib/format";
import { AreaMap } from "./AreaMap";

export type Measure = "total" | "perPerson";

export const ordinal = (n: number) => `${n}${[11, 12, 13].includes(n % 100) ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

/** Rupees per resident, written plainly: "₹12,400". */
export const perHead = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;

/** Totals per constituency for a year and kind, from the city matrix. */
export function useAreaTotals(city: CityFile, fy: string, cat: string) {
  return useMemo(() => {
    const by = new Map<string, { rs: number; works: number }>();
    for (const [area, f, c, rs, n] of city.matrix) {
      if (fy !== "all" && f !== fy) continue;
      if (cat !== "all" && c !== cat) continue;
      const v = by.get(area) ?? { rs: 0, works: 0 };
      v.rs += rs; v.works += n;
      by.set(area, v);
    }
    return by;
  }, [city, fy, cat]);
}

export function fyRange(fys: string[], fy: string) {
  return fy === "all" ? `FY ${fys[0]} to ${fys[fys.length - 1]}` : `FY ${fy}`;
}

/**
 * Compare the 28 constituencies: pick a year, a kind of work, and total or
 * per-resident. The map and the ranked list show the same numbers; the list
 * is the accessible version of the map.
 */
export function AreaExplorer({ areas, city, mapWards, mapClass = "h-[440px] sm:h-[560px]", initialArea = null, onArea }: {
  areas: AreasFile; city: CityFile; mapWards: MapWard[]; mapClass?: string; initialArea?: string | null; onArea?: (id: string | null) => void;
}) {
  const [fy, setFy] = useState("all");
  const [cat, setCat] = useState<string>("all");
  const [measure, setMeasure] = useState<Measure>("total");
  const [selected, setSel] = useState<string | null>(initialArea);
  const select = (id: string | null) => { setSel(id); onArea?.(id); };

  const totals = useAreaTotals(city, fy, cat);
  const byId = useMemo(() => new Map(areas.areas.map((a) => [a.id, a])), [areas]);
  const value = (id: string) => {
    const t = totals.get(id);
    if (!t) return undefined;
    if (measure === "total") return t.rs;
    const pop = byId.get(id)?.pop;
    return pop ? t.rs / pop : undefined;
  };
  const fmt = (v: number) => (measure === "total" ? inr(v) : perHead(v));
  const rows = areas.areas
    .map((a) => ({ a, v: value(a.id) ?? 0, works: totals.get(a.id)?.works ?? 0 }))
    .sort((p, q) => q.v - p.v);
  const max = rows[0]?.v || 1;
  const inAreas = areas.areas.reduce((t, a) => t + (totals.get(a.id)?.rs ?? 0), 0);
  const cityWide = totals.get("city")?.rs ?? 0;
  const vals = rows.map((r) => r.v).filter((v) => v > 0);
  const spread = vals.length > 1 ? vals[0] / vals[vals.length - 1] : undefined;
  const sel = selected ? rows.find((r) => r.a.id === selected) : undefined;
  const selRank = sel ? rows.indexOf(sel) + 1 : undefined;

  return (
    <div>
      {/* filters: one row above the chart */}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-rule pb-4" role="group" aria-label="Filters">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Measure">
          <button className="chip" aria-pressed={measure === "total"} onClick={() => setMeasure("total")}>Total paid</button>
          <button className="chip" aria-pressed={measure === "perPerson"} onClick={() => setMeasure("perPerson")}>Per resident</button>
        </div>
        <label className="text-[14px]">
          <span className="folio mr-2">Year</span>
          <select className="field !inline-block !w-auto pr-6" value={fy} onChange={(e) => setFy(e.target.value)}>
            <option value="all">All years</option>
            {city.fys.map((f) => <option key={f} value={f}>FY {f}</option>)}
          </select>
        </label>
        <label className="text-[14px]">
          <span className="folio mr-2">Kind of work</span>
          <select className="field !inline-block !w-auto pr-6" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="all">All kinds</option>
            {CATEGORIES.map((c: Category) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>

      <p className="mt-4 max-w-measure text-[17px] text-ink2" aria-live="polite">
        {fyRange(city.fys, fy)}{cat !== "all" ? `, ${cat.toLowerCase()}` : ""}: {inr(inAreas)} was filed under the 28 constituencies
        {measure === "perPerson" && spread && spread > 1.5 ? <>. Per resident, the highest got <strong className="font-medium text-ink">{spread >= 10 ? Math.round(spread) : spread.toFixed(1)} times</strong> as much as the lowest</> : null}.
        {cityWide > 0 && <> Another {inr(cityWide)} went through city-wide offices and belongs to no single constituency.</>}
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px]">
        <AreaMap
          wards={mapWards}
          value={value}
          format={fmt}
          areaName={(id) => byId.get(id)?.name ?? id}
          selected={selected}
          onSelect={select}
          className={mapClass}
          legend={measure === "total" ? "less → more paid" : "less → more per resident"}
          labels
        />
        <div>
          {sel ? (
            <div className="mb-4 border-2 border-ink p-4" aria-live="polite">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[24px] leading-tight">{sel.a.name}</p>
                <button className="folio hover:!text-ink" onClick={() => select(null)} aria-label="Clear selection">close ×</button>
              </div>
              <p className="mt-1 text-[15px] text-ink2">
                {fmt(sel.v)}{measure === "perPerson" ? " per resident" : ""} · {sel.works.toLocaleString("en-IN")} works · {selRank === 1 ? "highest of 28" : `${ordinal(selRank!)} of 28`}
              </p>
              <Link to={`/a/${sel.a.id}`} className="btn-ink mt-3 !min-h-9 !text-[11px]">Open its report card</Link>
            </div>
          ) : (
            <p className="folio mb-2">Click the map or a name · {measure === "total" ? "total paid" : "per resident"}</p>
          )}
          <ol className="max-h-[520px] overflow-y-auto">
            {rows.map((r, i) => (
              <li key={r.a.id}>
                <button
                  onClick={() => select(r.a.id === selected ? null : r.a.id)}
                  aria-pressed={r.a.id === selected}
                  className={`grid w-full grid-cols-[1.5rem_minmax(0,8.5rem)_1fr_auto] items-center gap-x-3 border-b border-rule py-2 text-left hover:text-sindoor ${r.a.id === selected ? "text-sindoor" : ""}`}
                >
                  <span className="num text-[12px] text-ink3">{i + 1}</span>
                  <span className="truncate text-[15px]">{r.a.name}</span>
                  <span className="relative h-[8px] bg-rule/60" aria-hidden="true"><span className="absolute inset-y-0 left-0 bg-sindoor" style={{ width: `${Math.max(0.6, (r.v / max) * 100)}%` }} /></span>
                  <span className="num text-right text-[13px]">{r.v ? fmt(r.v) : "—"}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
