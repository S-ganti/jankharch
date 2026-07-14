import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ProjectCard } from "../components/ProjectCard";
import { Icon } from "../components/icons";
import { CardSkeleton, EmptyState } from "../components/ui";
import { CATEGORIES, CITY_STATS, PROJECTS, type Category, type Status } from "../data/mock";
import { distanceKm, inr } from "../lib/format";
import { useApp } from "../state/AppState";

const STATUS_FILTERS: (Status | "All" | "Delayed")[] = [
  "All", "In Progress", "Tender Published", "Tender Awarded", "Completed", "Delayed",
];

type Sort = "nearest" | "newest" | "biggest";

export default function Feed() {
  const { location } = useApp();
  const [loading, setLoading] = useState(true);
  const [cats, setCats] = useState<Set<Category>>(new Set());
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("All");
  const [sort, setSort] = useState<Sort>(location ? "nearest" : "newest");
  const [count, setCount] = useState(12);

  // Simulated fetch for skeleton states
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, []);

  const toggleCat = (c: Category) =>
    setCats((s) => {
      const next = new Set(s);
      next.has(c) ? next.delete(c) : next.add(c);
      return next;
    });

  const filtered = useMemo(() => {
    let list = PROJECTS.filter((p) => (cats.size ? cats.has(p.category) : true));
    if (status === "Delayed") list = list.filter((p) => p.delayed);
    else if (status !== "All") list = list.filter((p) => p.status === status);
    const sorted = [...list];
    if (sort === "nearest" && location)
      sorted.sort((a, b) =>
        distanceKm(location.x, location.y, a.x, a.y) - distanceKm(location.x, location.y, b.x, b.y));
    else if (sort === "biggest") sorted.sort((a, b) => b.budgetL - a.budgetL);
    else sorted.sort((a, b) => (a.lastUpdate < b.lastUpdate ? 1 : -1));
    return sorted;
  }, [cats, status, sort, location]);

  const visible = filtered.slice(0, count);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white sm:text-3xl">
            Spending near {location ? location.name : "you"}
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-500 dark:text-ink-400">
            {filtered.length} projects · ₹{Math.round(filtered.reduce((s, p) => s + p.budgetL, 0) / 100).toLocaleString("en-IN")} Cr tracked
            {!location && (
              <>
                {" · "}
                <Link to="/onboarding" className="font-semibold text-royal-600 hover:underline dark:text-royal-400">
                  Set your location
                </Link>{" "}
                for distances
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="text-[13px] font-medium text-ink-500 dark:text-ink-400">Sort</label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-[13.5px] font-medium text-ink-700 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200"
          >
            <option value="nearest">Nearest first</option>
            <option value="newest">Recently updated</option>
            <option value="biggest">Biggest budget</option>
          </select>
        </div>
      </div>

      {/* Sticky filter bar */}
      <div className="sticky top-16 z-30 -mx-4 mt-6 px-4 py-3 glass sm:-mx-6 sm:px-6">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`chip ${status === s ? "chip-active" : "chip-idle"}`}
              aria-pressed={status === s}
            >
              {s === "Delayed" && <Icon name="alert" size={12} />}
              {s}
            </button>
          ))}
          <span className="mx-1 my-auto h-5 w-px shrink-0 bg-ink-200 dark:bg-ink-700" aria-hidden="true" />
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => toggleCat(c)}
              className={`chip ${cats.has(c) ? "chip-active" : "chip-idle"}`}
              aria-pressed={cats.has(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)
          : visible.map((p, i) => <ProjectCard key={p.id} project={p} index={i} />)}
      </div>

      {!loading && visible.length === 0 && (
        <div className="mt-6">
          <EmptyState
            icon="filter"
            title="No projects match these filters"
            sub="Try removing a category filter or switching the status back to All."
            action={
              <button
                onClick={() => { setCats(new Set()); setStatus("All"); }}
                className="rounded-xl bg-royal-600 px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-royal-700"
              >
                Clear all filters
              </button>
            }
          />
        </div>
      )}

      {!loading && count < filtered.length && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={() => setCount((c) => c + 12)}
            className="rounded-xl border border-ink-200 bg-white px-6 py-3 text-[14px] font-semibold text-ink-700 shadow-soft transition-all hover:border-royal-300 hover:text-royal-700 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200"
          >
            Load {Math.min(12, filtered.length - count)} more projects
          </button>
        </div>
      )}

      {/* Feed footer stat */}
      <p className="mt-10 text-center text-[12.5px] text-ink-400 dark:text-ink-500">
        Tracking {CITY_STATS.projects} projects worth {inr(CITY_STATS.totalCr * 100)} across {CITY_STATS.wards} wards of Bengaluru.
      </p>
    </div>
  );
}
