import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BengaluruMap } from "../components/BengaluruMap";
import { Icon } from "../components/icons";
import { StatusBadge } from "../components/ui";
import { CATEGORY_META, PROJECTS, type Category } from "../data/mock";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

const FILTERS: { label: string; cats: Category[] }[] = [
  { label: "Roads", cats: ["Roads"] }, { label: "Parks", cats: ["Parks"] },
  { label: "Water", cats: ["Water", "Drainage"] }, { label: "Buildings", cats: ["Buildings"] },
  { label: "Health", cats: ["Hospitals"] }, { label: "Schools", cats: ["Schools"] },
  { label: "Transport", cats: ["Transport"] }, { label: "Utilities", cats: ["Lighting", "Waste"] },
];

export default function MapPage() {
  const { location } = useApp();
  const [active, setActive] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [onlyRisky, setOnlyRisky] = useState(false);

  const projects = useMemo(() => {
    let list = PROJECTS;
    if (active.size) {
      const categories = new Set(FILTERS.filter((filter) => active.has(filter.label)).flatMap((filter) => filter.cats));
      list = list.filter((project) => categories.has(project.category));
    }
    return onlyRisky ? list.filter((project) => project.riskFlags.length > 0) : list;
  }, [active, onlyRisky]);

  const selected = projects.find((project) => project.id === selectedId) ?? null;
  const totalCr = Math.round(projects.reduce((sum, project) => sum + project.budgetL, 0) / 100);
  const toggle = (label: string) => setActive((current) => { const next = new Set(current); next.has(label) ? next.delete(label) : next.add(label); return next; });

  return (
    <div className="bg-ink-950 text-white">
      <header className="mx-auto flex max-w-[1440px] flex-col gap-5 border-b border-white/15 px-4 py-7 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
        <div><p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-saffron-300">Spatial public ledger</p><h1 className="mt-2 font-display text-5xl font-semibold">Bengaluru ward map</h1><p className="mt-2 text-[12px] text-ink-300">{projects.length} visible records · {inr(totalCr * 100)} {location ? `· centred near ${location.name}` : ""}</p></div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 border border-white/25 px-4 text-[11px] font-bold"><input type="checkbox" checked={onlyRisky} onChange={(event) => setOnlyRisky(event.target.checked)} className="h-4 w-4 accent-orange-500" /><Icon name="alert" size={14} className="text-saffron-300" /> Show accountability risks only</label>
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-2 overflow-x-auto border-b border-white/15 px-4 py-3 sm:px-6 lg:px-8">
        <button onClick={() => setActive(new Set())} className={`min-h-10 shrink-0 border px-3 text-[10px] font-bold uppercase tracking-wider ${active.size === 0 ? "border-saffron-400 bg-saffron-400 text-ink-950" : "border-white/20 text-ink-300"}`}>All layers</button>
        {FILTERS.map((filter) => <button key={filter.label} onClick={() => toggle(filter.label)} aria-pressed={active.has(filter.label)} className={`min-h-10 shrink-0 border px-3 text-[10px] font-bold uppercase tracking-wider ${active.has(filter.label) ? "border-saffron-400 bg-saffron-400 text-ink-950" : "border-white/20 text-ink-300 hover:border-white/60"}`}><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_META[filter.cats[0]].mapColor }} />{filter.label}</button>)}
      </div>

      <main className="mx-auto grid max-w-[1440px] lg:grid-cols-[1fr_380px]">
        <div className="relative min-h-[620px] border-b border-white/15 lg:border-b-0 lg:border-r">
          <BengaluruMap projects={projects} height="h-[620px] lg:h-[calc(100vh-245px)] lg:min-h-[650px]" selectedId={selectedId} onSelect={setSelectedId} userLocation={location ? { x: location.x, y: location.y, name: location.name } : null} />
          <p className="pointer-events-none absolute bottom-4 left-4 border border-white/15 bg-ink-950/85 px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-ink-300 backdrop-blur">Select a pin to inspect its record</p>
        </div>

        <aside className="max-h-[calc(100vh-245px)] min-h-[650px] overflow-y-auto bg-[#fffdf8] text-ink-900 dark:bg-ink-925 dark:text-white" aria-label="Projects on map">
          <div className="sticky top-0 z-10 border-b border-ink-300 bg-[#fffdf8]/95 px-5 py-4 backdrop-blur dark:border-ink-700 dark:bg-ink-925/95"><p className="data-label">{selected ? "Selected record" : "Records in view"}</p><p className="mt-1 font-display text-2xl font-semibold">{selected ? selected.area : `${projects.length} public works`}</p></div>
          {selected ? (
            <div className="p-5">
              <button onClick={() => setSelectedId(null)} className="mb-5 inline-flex min-h-11 items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-royal-700 dark:text-royal-300"><Icon name="arrowLeft" size={13} /> All visible records</button>
              <p className="data-label">{selected.category} · {selected.deptShort}</p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight">{selected.name}</h2>
              <div className="mt-5"><StatusBadge status={selected.status} delayed={selected.delayed} /></div>
              <dl className="mt-6 divide-y divide-ink-300 border-y border-ink-300 dark:divide-ink-700 dark:border-ink-700">{[["Sanctioned", inr(selected.budgetL)], ["Released", inr(selected.spentL)], ["Location", `Ward ${selected.ward}, ${selected.area}`], ["Physical progress", `${selected.progressPct}%`]].map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-3"><dt className="text-[10px] font-bold uppercase tracking-wider text-ink-500">{label}</dt><dd className="text-right text-[12px] font-extrabold">{value}</dd></div>)}</dl>
              {selected.riskFlags.length > 0 && <div className="mt-5 border-l-4 border-red-600 bg-red-50 p-4 text-[11px] font-bold leading-5 text-red-900 dark:bg-red-950/40 dark:text-red-200"><Icon name="alert" size={14} className="mb-2" />{selected.riskFlags[0]}</div>}
              <Link to={`/project/${selected.id}`} className="mt-6 flex min-h-12 items-center justify-center gap-2 bg-ink-900 text-[11px] font-extrabold uppercase tracking-wider text-white dark:bg-saffron-400 dark:text-ink-950">Open full money trail <Icon name="arrowRight" size={14} /></Link>
            </div>
          ) : (
            <ul className="divide-y divide-ink-200 dark:divide-ink-800">{projects.slice(0, 40).map((project) => <li key={project.id}><button onClick={() => setSelectedId(project.id)} className="grid min-h-[78px] w-full grid-cols-[9px_1fr_auto] items-center gap-3 px-5 text-left transition hover:bg-ink-50 dark:hover:bg-ink-900"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_META[project.category].mapColor }} /><span className="min-w-0"><span className="block truncate text-[12px] font-extrabold">{project.name}</span><span className="mt-1 block text-[9px] font-bold uppercase tracking-wider text-ink-500">Ward {project.ward} · {project.area} · {project.status}</span></span><span className="font-display text-base font-semibold">{inr(project.budgetL)}</span></button></li>)}</ul>
          )}
        </aside>
      </main>
    </div>
  );
}
