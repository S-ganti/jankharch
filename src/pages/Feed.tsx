import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ProjectCard } from "../components/ProjectCard";
import { Icon } from "../components/icons";
import { CardSkeleton, EmptyState } from "../components/ui";
import { CATEGORIES, CITY_STATS, PROJECTS, type Category, type Status } from "../data/mock";
import { distanceKm, inr } from "../lib/format";
import { useApp } from "../state/AppState";

const STATUS_FILTERS: (Status | "All" | "Delayed")[] = ["All", "In Progress", "Tender Published", "Tender Awarded", "Completed", "Delayed"];
type Sort = "nearest" | "newest" | "biggest";

export default function Feed() {
  const { location } = useApp();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Set<Category>>(new Set());
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("All");
  const [sort, setSort] = useState<Sort>(location ? "nearest" : "newest");
  const [count, setCount] = useState(12);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(timer);
  }, []);

  const toggleCategory = (category: Category) => setCategories((selected) => {
    const next = new Set(selected);
    next.has(category) ? next.delete(category) : next.add(category);
    return next;
  });

  const filtered = useMemo(() => {
    let list = PROJECTS.filter((project) => categories.size === 0 || categories.has(project.category));
    if (status === "Delayed") list = list.filter((project) => project.delayed);
    else if (status !== "All") list = list.filter((project) => project.status === status);
    const sorted = [...list];
    if (sort === "nearest" && location) sorted.sort((a, b) => distanceKm(location.x, location.y, a.x, a.y) - distanceKm(location.x, location.y, b.x, b.y));
    else if (sort === "biggest") sorted.sort((a, b) => b.budgetL - a.budgetL);
    else sorted.sort((a, b) => b.lastUpdate.localeCompare(a.lastUpdate));
    return sorted;
  }, [categories, status, sort, location]);

  const total = Math.round(filtered.reduce((sum, project) => sum + project.budgetL, 0) / 100);
  const clear = () => { setCategories(new Set()); setStatus("All"); };

  return (
    <div>
      <header className="border-b border-ink-300 bg-ink-900 text-white dark:border-ink-800">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-saffron-300">Bengaluru city desk · Public expenditure feed</p>
              <h1 className="mt-4 font-display text-5xl font-semibold tracking-[-0.035em] sm:text-6xl">
                What changed {location ? `near ${location.name}` : "across the city"}
              </h1>
              <p className="mt-4 max-w-2xl text-[14px] leading-6 text-ink-300">
                New approvals, tender awards, payments and delays—translated into a chronological citizen briefing.
                {!location && <><span> </span><Link to="/onboarding" className="font-bold text-saffron-300 underline underline-offset-4">Set your location</Link> to sort by distance.</>}
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-px overflow-hidden border border-white/20 bg-white/20 lg:min-w-[430px]">
              <div className="bg-ink-900 p-4"><dt className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Records</dt><dd className="mt-1 font-display text-2xl">{filtered.length}</dd></div>
              <div className="bg-ink-900 p-4"><dt className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Value</dt><dd className="mt-1 font-display text-2xl">₹{total} Cr</dd></div>
              <div className="bg-ink-900 p-4"><dt className="text-[9px] font-bold uppercase tracking-wider text-ink-400">At risk</dt><dd className="mt-1 font-display text-2xl text-saffron-300">{CITY_STATS.flagged}</dd></div>
            </dl>
          </div>
        </div>
      </header>

      <div className="sticky top-[98px] z-30 border-b border-ink-300 bg-[#fffdf8]/95 backdrop-blur-xl dark:border-ink-800 dark:bg-ink-950/95">
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
          <span className="mr-2 hidden text-[9px] font-extrabold uppercase tracking-wider text-ink-500 sm:block">Show</span>
          {STATUS_FILTERS.map((item) => (
            <button key={item} onClick={() => setStatus(item)} aria-pressed={status === item} className={`min-h-10 shrink-0 border px-3 text-[11px] font-bold transition ${status === item ? "border-ink-900 bg-ink-900 text-white dark:border-saffron-400 dark:bg-saffron-400 dark:text-ink-950" : "border-ink-300 text-ink-600 hover:border-royal-600 hover:text-royal-700 dark:border-ink-700 dark:text-ink-300"}`}>
              {item === "Delayed" && <Icon name="alert" size={12} className="mr-1.5 inline" />}{item}
            </button>
          ))}
          <label className="ml-auto flex min-h-10 shrink-0 items-center gap-2 border-l border-ink-300 pl-4 text-[10px] font-bold uppercase tracking-wider text-ink-500 dark:border-ink-700">
            Sort
            <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="min-h-10 border border-ink-300 bg-transparent px-3 text-[11px] font-bold normal-case text-ink-800 dark:border-ink-700 dark:text-white">
              <option value="newest">Latest update</option>
              <option value="nearest">Nearest first</option>
              <option value="biggest">Largest budget</option>
            </select>
          </label>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[220px_1fr] lg:px-8 lg:py-12">
        <aside className="hidden lg:block" aria-label="Project category filters">
          <div className="sticky top-[178px]">
            <div className="flex items-center justify-between border-b-2 border-ink-900 pb-3 dark:border-saffron-400">
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-900 dark:text-white">Project sectors</h2>
              {(categories.size > 0 || status !== "All") && <button onClick={clear} className="text-[10px] font-bold text-royal-700 underline dark:text-royal-300">Reset</button>}
            </div>
            <div className="mt-3 space-y-1">
              {CATEGORIES.map((category) => {
                const active = categories.has(category);
                const number = PROJECTS.filter((project) => project.category === category).length;
                return (
                  <button key={category} onClick={() => toggleCategory(category)} aria-pressed={active} className={`flex min-h-11 w-full items-center justify-between border-l-2 px-3 text-left text-[12px] font-bold transition ${active ? "border-saffron-500 bg-saffron-50 text-ink-900 dark:bg-saffron-900/20 dark:text-white" : "border-transparent text-ink-600 hover:border-ink-300 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-900"}`}>
                    {category}<span className="text-[10px] text-ink-400">{number}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-8 border border-ink-300 p-4 dark:border-ink-700">
              <Icon name="info" size={16} className="text-royal-700 dark:text-royal-300" />
              <p className="mt-3 text-[11px] font-bold leading-5 text-ink-700 dark:text-ink-300">This MVP uses illustrative data to demonstrate the citizen experience.</p>
            </div>
          </div>
        </aside>

        <main>
          <div className="mb-5 flex items-center justify-between">
            <p className="text-[11px] font-bold text-ink-500 dark:text-ink-400">Showing {Math.min(count, filtered.length)} of {filtered.length} records</p>
            <p className="hidden text-[10px] font-bold uppercase tracking-wider text-ink-400 sm:block">Latest verified change first</p>
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            {loading ? Array.from({ length: 6 }, (_, index) => <CardSkeleton key={index} />) : filtered.slice(0, count).map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}
          </div>

          {!loading && filtered.length === 0 && <EmptyState icon="filter" title="No records match" sub="Remove a sector or status filter to broaden the ledger." action={<button onClick={clear} className="min-h-11 bg-ink-900 px-5 text-sm font-bold text-white">Clear filters</button>} />}

          {!loading && count < filtered.length && (
            <div className="mt-10 flex justify-center">
              <button onClick={() => setCount((current) => current + 12)} className="min-h-12 border border-ink-900 px-7 text-[11px] font-extrabold uppercase tracking-wider text-ink-900 transition hover:bg-ink-900 hover:text-white dark:border-white dark:text-white dark:hover:bg-white dark:hover:text-ink-950">
                Load {Math.min(12, filtered.length - count)} more records
              </button>
            </div>
          )}
          <p className="mt-12 border-t border-ink-300 pt-5 text-center text-[10px] font-bold uppercase tracking-wider text-ink-500 dark:border-ink-700">Tracking {CITY_STATS.projects} illustrative projects worth {inr(CITY_STATS.totalCr * 100)} across {CITY_STATS.wards} Bengaluru wards.</p>
        </main>
      </div>
    </div>
  );
}
