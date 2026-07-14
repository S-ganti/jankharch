import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BengaluruMap } from "../components/BengaluruMap";
import { Icon } from "../components/icons";
import { StatusBadge } from "../components/ui";
import { CATEGORY_META, PROJECTS, type Category } from "../data/mock";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

// Map filter groups per the brief: Roads, Parks, Water, Buildings, Hospitals, Schools (+ the rest)
const FILTERS: { label: string; cats: Category[] }[] = [
  { label: "Roads", cats: ["Roads"] },
  { label: "Parks", cats: ["Parks"] },
  { label: "Water", cats: ["Water", "Drainage"] },
  { label: "Buildings", cats: ["Buildings"] },
  { label: "Hospitals", cats: ["Hospitals"] },
  { label: "Schools", cats: ["Schools"] },
  { label: "Transport", cats: ["Transport"] },
  { label: "Utilities", cats: ["Lighting", "Waste"] },
];

export default function MapPage() {
  const { location } = useApp();
  const [active, setActive] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [onlyRisky, setOnlyRisky] = useState(false);

  const projects = useMemo(() => {
    let list = PROJECTS;
    if (active.size) {
      const allowed = new Set(FILTERS.filter((f) => active.has(f.label)).flatMap((f) => f.cats));
      list = list.filter((p) => allowed.has(p.category));
    }
    if (onlyRisky) list = list.filter((p) => p.riskFlags.length > 0);
    return list;
  }, [active, onlyRisky]);

  const toggle = (label: string) =>
    setActive((s) => {
      const next = new Set(s);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });

  const selected = projects.find((p) => p.id === selectedId) ?? null;
  const totalCr = Math.round(projects.reduce((s, p) => s + p.budgetL, 0) / 100);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white">City map</h1>
          <p className="mt-1 text-[13.5px] text-ink-500 dark:text-ink-400">
            {projects.length} projects · {inr(totalCr * 100)} visible {location && <>· centred on {location.name}</>}
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-[13px] font-medium text-ink-600 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-300">
          <input
            type="checkbox"
            checked={onlyRisky}
            onChange={(e) => setOnlyRisky(e.target.checked)}
            className="h-4 w-4 accent-red-600"
          />
          <Icon name="alert" size={14} className="text-red-500" />
          Risk-flagged only
        </label>
      </div>

      {/* Filter chips */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          onClick={() => setActive(new Set())}
          className={`chip ${active.size === 0 ? "chip-active" : "chip-idle"}`}
        >
          All layers
        </button>
        {FILTERS.map((f) => (
          <button
            key={f.label}
            onClick={() => toggle(f.label)}
            aria-pressed={active.has(f.label)}
            className={`chip ${active.has(f.label) ? "chip-active" : "chip-idle"}`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: CATEGORY_META[f.cats[0]].mapColor }}
            />
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* Map */}
        <div className="card overflow-hidden">
          <BengaluruMap
            projects={projects}
            height="h-[520px] lg:h-[640px]"
            selectedId={selectedId}
            onSelect={setSelectedId}
            userLocation={location ? { x: location.x, y: location.y, name: location.name } : null}
          />
        </div>

        {/* Side list */}
        <aside className="flex max-h-[640px] flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft dark:border-ink-800 dark:bg-ink-900">
          <div className="border-b border-ink-100 px-4 py-3 dark:border-ink-800">
            <p className="text-[13.5px] font-bold text-ink-900 dark:text-white">
              {selected ? "Selected project" : "Projects in view"}
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {selected ? (
              <div className="animate-fade-in space-y-4 p-2">
                <p className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: CATEGORY_META[selected.category].color }}>
                  {selected.category} · {selected.deptShort}
                </p>
                <h3 className="text-[17px] font-bold leading-snug text-ink-900 dark:text-white">{selected.name}</h3>
                <StatusBadge status={selected.status} delayed={selected.delayed} />
                <dl className="space-y-2 text-[13.5px]">
                  {[
                    ["Budget", inr(selected.budgetL)],
                    ["Released", inr(selected.spentL)],
                    ["Ward", `${selected.ward} (${selected.area})`],
                    ["Progress", `${selected.progressPct}%`],
                  ].map(([t, v]) => (
                    <div key={t} className="flex justify-between border-b border-ink-100 pb-2 dark:border-ink-800">
                      <dt className="text-ink-500 dark:text-ink-400">{t}</dt>
                      <dd className="font-semibold text-ink-900 dark:text-white tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
                <Link
                  to={`/project/${selected.id}`}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-royal-600 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-royal-700"
                >
                  View money trail <Icon name="arrowRight" size={14} />
                </Link>
                <button
                  onClick={() => setSelectedId(null)}
                  className="w-full rounded-xl border border-ink-200 py-2 text-[13px] font-medium text-ink-500 dark:border-ink-700 dark:text-ink-400"
                >
                  Back to list
                </button>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {projects.slice(0, 30).map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => setSelectedId(p.id)}
                      className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-ink-50 dark:hover:bg-ink-800/60"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: CATEGORY_META[p.category].mapColor }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-ink-800 dark:text-ink-100">{p.name}</span>
                        <span className="block text-[11.5px] text-ink-400">{p.area} · {p.status}</span>
                      </span>
                      <span className="shrink-0 text-[13px] font-bold text-ink-900 dark:text-white tabular-nums">{inr(p.budgetL)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-500 dark:text-ink-400">
        <span className="font-semibold text-ink-700 dark:text-ink-200">Legend:</span>
        {Object.entries(CATEGORY_META).map(([cat, m]) => (
          <span key={cat} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.mapColor }} />
            {cat}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Risk flag
        </span>
      </div>
    </div>
  );
}
