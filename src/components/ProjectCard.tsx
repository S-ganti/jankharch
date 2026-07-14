import { Link } from "react-router-dom";
import { contractorById, deptByShort, type Project } from "../data/mock";
import { distanceKm, fmtDate, inr, timeAgo } from "../lib/format";
import { useApp } from "../state/AppState";
import { Icon } from "./icons";
import { StatusBadge } from "./ui";

export function ProjectCard({ project: p, index = 0 }: { project: Project; index?: number }) {
  const { saved, toggleSaved, location, showToast } = useApp();
  const dept = deptByShort(p.deptShort);
  const contractor = contractorById(p.contractorId);
  const isSaved = saved.includes(p.id);
  const distance = location ? distanceKm(location.x, location.y, p.x, p.y) : null;
  const released = p.budgetL ? Math.round((p.spentL / p.budgetL) * 100) : 0;

  const share = async () => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}#/project/${p.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Project link copied");
    } catch {
      showToast(url);
    }
  };

  return (
    <article className="group flex h-full flex-col border border-ink-300 bg-[#fffdf8] transition duration-300 hover:-translate-y-1 hover:border-royal-600 hover:shadow-pop dark:border-ink-700 dark:bg-ink-925" style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}>
      <div className="flex items-center justify-between border-b border-ink-200 px-5 py-3 dark:border-ink-800">
        <div className="flex items-center gap-2">
          <span className="grid h-7 min-w-7 place-items-center bg-ink-900 px-1.5 text-[9px] font-extrabold uppercase text-white dark:bg-saffron-400 dark:text-ink-950" aria-hidden="true">
            {p.category.slice(0, 2)}
          </span>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-600 dark:text-ink-300">{p.category}</span>
        </div>
        <span className="text-[10px] font-bold text-ink-500 dark:text-ink-400">Updated {timeAgo(p.lastUpdate)}</span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-500 dark:text-ink-400">
          <span className="text-royal-700 dark:text-royal-300">{dept.short}</span>
          <span aria-hidden="true">/</span>
          <span>{p.area}</span>
          <span aria-hidden="true">/</span>
          <span>Ward {p.ward}</span>
          {distance !== null && <span className="ml-auto normal-case tracking-normal text-saffron-700 dark:text-saffron-300">{distance} km away</span>}
        </div>

        <Link to={`/project/${p.id}`} className="mt-4 block focus-visible:outline-offset-4">
          <h2 className="font-display text-[24px] font-semibold leading-[1.08] tracking-[-0.02em] text-ink-900 transition group-hover:text-royal-700 dark:text-white dark:group-hover:text-royal-300">
            {p.name}
          </h2>
        </Link>

        <div className="mt-5 flex items-end justify-between gap-4 border-y border-ink-200 py-4 dark:border-ink-800">
          <div>
            <p className="data-label">Sanctioned value</p>
            <p className="mt-1 font-display text-[30px] font-semibold leading-none text-ink-900 dark:text-white">{inr(p.budgetL)}</p>
          </div>
          <StatusBadge status={p.status} delayed={p.delayed} />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-ink-500 dark:text-ink-400">
            <span>{inr(p.spentL)} released</span>
            <span>{p.progressPct}% work complete</span>
          </div>
          <div className="relative h-2 overflow-hidden bg-ink-100 dark:bg-ink-800" aria-label={`${p.progressPct}% project progress`}>
            <div className={`absolute inset-y-0 left-0 ${p.delayed ? "bg-red-600" : "bg-civic-500"}`} style={{ width: `${p.progressPct}%` }} />
            <span className="absolute inset-y-0 w-px bg-ink-900 dark:bg-white" style={{ left: `${Math.min(released, 100)}%` }} aria-hidden="true" />
          </div>
        </div>

        <div className="mt-5 flex-1 border-l-2 border-saffron-400 pl-4">
          <p className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-royal-700 dark:text-royal-300">
            <Icon name="sparkles" size={12} /> Plain-language brief
          </p>
          <p className="mt-2 line-clamp-3 text-[13px] leading-6 text-ink-700 dark:text-ink-300">{p.aiSummary}</p>
        </div>

        {p.riskFlags.length > 0 ? (
          <div className="mt-5 flex items-start gap-2 border border-red-300 bg-red-50 px-3 py-2.5 text-[11px] font-bold leading-5 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
            {p.riskFlags.length} automated risk {p.riskFlags.length === 1 ? "signal" : "signals"} detected
          </div>
        ) : null}

        <div className="mt-5 flex items-center justify-between border-t border-ink-200 pt-4 dark:border-ink-800">
          <div className="flex gap-1">
            <button onClick={() => toggleSaved(p.id)} aria-pressed={isSaved} aria-label={isSaved ? "Remove project from watchlist" : "Add project to watchlist"} className={`inline-flex min-h-11 items-center gap-1.5 px-2 text-[11px] font-bold transition ${isSaved ? "text-saffron-700 dark:text-saffron-300" : "text-ink-600 hover:text-royal-700 dark:text-ink-300"}`}>
              <Icon name="bookmark" size={15} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Watching" : "Watch"}
            </button>
            <button onClick={share} aria-label="Copy project link" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-[11px] font-bold text-ink-600 hover:text-royal-700 dark:text-ink-300">
              <Icon name="share" size={15} /> Share
            </button>
          </div>
          <Link to={`/project/${p.id}`} className="inline-flex min-h-11 items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-royal-700 hover:gap-3 dark:text-royal-300">
            Open ledger <Icon name="arrowRight" size={14} />
          </Link>
        </div>
        <p className="mt-2 truncate text-[10px] text-ink-500 dark:text-ink-400">
          {contractor ? `Awarded to ${contractor.name}` : "Contractor not yet awarded"} · Approved {fmtDate(p.approvalDate)}
        </p>
      </div>
    </article>
  );
}
