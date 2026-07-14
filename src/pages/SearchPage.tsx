import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ProjectCard } from "../components/ProjectCard";
import { Icon } from "../components/icons";
import { EmptyState, Pill } from "../components/ui";
import {
  AREAS, CONTRACTORS, DEPARTMENTS, PROJECTS, contractorById,
} from "../data/mock";
import { inr } from "../lib/format";

const SUGGESTIONS = [
  "Whitefield", "BBMP", "Ward 112", "Storm water drain", "L&T Construction",
  "BWSSB", "Koramangala", "school", "₹10 Cr+", "delayed",
];

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [debounced, setDebounced] = useState(q);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(q);
      setParams(q ? { q } : {}, { replace: true });
    }, 220);
    return () => clearTimeout(t);
  }, [q, setParams]);

  useEffect(() => {
    const fromUrl = params.get("q") ?? "";
    setQ((cur) => (cur === fromUrl ? cur : fromUrl));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get("q")]);

  const needle = debounced.trim().toLowerCase();

  const results = useMemo(() => {
    if (!needle) return { projects: [], departments: [], contractors: [], wards: [] as typeof AREAS };

    const budgetMatch = needle.match(/₹?\s*(\d+)\s*cr\+?/i);
    const minBudgetL = budgetMatch ? parseInt(budgetMatch[1], 10) * 100 : null;

    const projects = PROJECTS.filter((p) => {
      if (minBudgetL) return p.budgetL >= minBudgetL;
      if (needle === "delayed") return p.delayed;
      const contractor = contractorById(p.contractorId);
      const hay = `${p.name} ${p.area} ${p.zone} ${p.deptShort} ${p.category} ${p.tenderNo} ward ${p.ward} ${contractor?.name ?? ""} ${p.status}`.toLowerCase();
      return hay.includes(needle);
    });

    const departments = DEPARTMENTS.filter((d) =>
      `${d.short} ${d.full}`.toLowerCase().includes(needle));
    const contractors = CONTRACTORS.filter((c) => c.name.toLowerCase().includes(needle));
    const wards = AREAS.filter((a) =>
      a.name.toLowerCase().includes(needle) || `ward ${a.ward}`.includes(needle));

    return { projects, departments, contractors, wards };
  }, [needle]);

  const total = results.projects.length + results.departments.length + results.contractors.length + results.wards.length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-center text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white sm:text-3xl">
        Search everything the city spends
      </h1>
      <p className="mt-2 text-center text-[14px] text-ink-500 dark:text-ink-400">
        Projects, departments, contractors, budgets, wards and tender numbers — one box.
      </p>

      {/* Search box */}
      <div className="relative mx-auto mt-8 max-w-2xl">
        <Icon name="search" size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder='Try "Whitefield", "Ward 112", "BWSSB" or "₹10 Cr+"'
          className="w-full rounded-2xl border border-ink-200 bg-white py-4 pl-12 pr-12 text-[16px] text-ink-900 shadow-soft transition-shadow placeholder:text-ink-400 focus:shadow-lift dark:border-ink-700 dark:bg-ink-900 dark:text-white"
          aria-label="Global search"
        />
        {q && (
          <button
            onClick={() => setQ("")}
            aria-label="Clear search"
            className="absolute right-3.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-ink-100 text-ink-500 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-400"
          >
            <Icon name="x" size={14} />
          </button>
        )}
      </div>

      {/* Suggestions */}
      {!needle && (
        <div className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => setQ(s)} className="chip chip-idle">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Results */}
      {needle && (
        <div className="mt-10 space-y-10">
          <p className="text-[13.5px] text-ink-500 dark:text-ink-400">
            {total} result{total !== 1 ? "s" : ""} for <span className="font-semibold text-ink-900 dark:text-white">“{debounced}”</span>
          </p>

          {results.wards.length > 0 && (
            <section aria-labelledby="w-h">
              <h2 id="w-h" className="label-caps mb-3">Wards & areas</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.wards.map((a) => (
                  <button key={a.name} onClick={() => setQ(a.name)} className="card card-hover flex items-center gap-3 p-4 text-left">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-civic-50 text-civic-600 dark:bg-civic-950/60 dark:text-civic-400">
                      <Icon name="mapPin" size={17} />
                    </span>
                    <span>
                      <span className="block text-[14px] font-bold text-ink-900 dark:text-white">{a.name}</span>
                      <span className="block text-[12px] text-ink-400">Ward {a.ward} · {a.zone} zone</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.departments.length > 0 && (
            <section aria-labelledby="d-h">
              <h2 id="d-h" className="label-caps mb-3">Departments</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {results.departments.map((d) => {
                  const projs = PROJECTS.filter((p) => p.deptShort === d.short);
                  const cr = Math.round(projs.reduce((s, p) => s + p.budgetL, 0) / 100);
                  return (
                    <button key={d.short} onClick={() => setQ(d.short)} className="card card-hover flex items-center gap-4 p-5 text-left">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: d.color }}>
                        <Icon name="landmark" size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-bold text-ink-900 dark:text-white">{d.full}</span>
                        <span className="block text-[12.5px] text-ink-400">{projs.length} projects · {inr(cr * 100)} tracked</span>
                      </span>
                      <Icon name="chevronRight" size={16} className="shrink-0 text-ink-300" />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {results.contractors.length > 0 && (
            <section aria-labelledby="c-h">
              <h2 id="c-h" className="label-caps mb-3">Contractors</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {results.contractors.map((c) => (
                  <div key={c.id} className="card flex items-center gap-4 p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-[14px] font-extrabold text-ink-600 dark:bg-ink-800 dark:text-ink-300">
                      {c.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold text-ink-900 dark:text-white">{c.name}</p>
                      <p className="text-[12.5px] text-ink-400">
                        {c.city} · {c.activeProjects} active · {c.completedProjects} completed
                      </p>
                    </div>
                    <Pill tone={c.onTimePct >= 75 ? "green" : c.onTimePct >= 65 ? "gold" : "red"}>
                      {c.onTimePct}% on-time
                    </Pill>
                  </div>
                ))}
              </div>
            </section>
          )}

          {results.projects.length > 0 && (
            <section aria-labelledby="p-h">
              <h2 id="p-h" className="label-caps mb-3">Projects ({results.projects.length})</h2>
              <div className="grid gap-5 md:grid-cols-2">
                {results.projects.slice(0, 12).map((p, i) => (
                  <ProjectCard key={p.id} project={p} index={i} />
                ))}
              </div>
              {results.projects.length > 12 && (
                <p className="mt-4 text-center text-[13px] text-ink-400">
                  Showing 12 of {results.projects.length} — refine your search to narrow down.
                </p>
              )}
            </section>
          )}

          {total === 0 && (
            <EmptyState
              icon="search"
              title={`Nothing found for “${debounced}”`}
              sub="Try an area (Whitefield), a department (BBMP), a ward (Ward 112), or a budget filter (₹10 Cr+)."
              action={
                <Link to="/feed" className="rounded-xl bg-royal-600 px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-royal-700">
                  Browse the full feed
                </Link>
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
