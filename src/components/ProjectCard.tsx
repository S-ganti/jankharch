import { Link, useNavigate } from "react-router-dom";
import { CATEGORY_META, contractorById, deptByShort, type Project } from "../data/mock";
import { distanceKm, fmtDate, inr, timeAgo } from "../lib/format";
import { useApp } from "../state/AppState";
import { Icon } from "./icons";
import { ProgressBar, StatusBadge } from "./ui";

export function ProjectCard({ project: p, index = 0 }: { project: Project; index?: number }) {
  const { saved, toggleSaved, location, showToast } = useApp();
  const navigate = useNavigate();
  const meta = CATEGORY_META[p.category];
  const dept = deptByShort(p.deptShort);
  const contractor = contractorById(p.contractorId);
  const isSaved = saved.includes(p.id);
  const dist = location ? distanceKm(location.x, location.y, p.x, p.y) : null;

  const share = async () => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}#/project/${p.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied to clipboard");
    } catch {
      showToast(url);
    }
  };

  return (
    <article
      className="card card-hover min-w-0 p-5 sm:p-6 focus-within:ring-2 focus-within:ring-royal-500/40"
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      {/* Header */}
      <div className="flex items-start gap-3.5">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg"
          style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
          aria-hidden="true"
        >
          {meta.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-500 dark:text-ink-400">
            <span className="font-semibold text-ink-700 dark:text-ink-200">{dept.short}</span>
            <span aria-hidden="true">·</span>
            <span>{p.area} · Ward {p.ward}</span>
            {dist !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 font-medium text-royal-600 dark:text-royal-400">
                  <Icon name="mapPin" size={11} /> {dist} km away
                </span>
              </>
            )}
          </div>
          <Link
            to={`/project/${p.id}`}
            className="mt-1 block text-[16.5px] font-bold leading-snug tracking-tight text-ink-900 hover:text-royal-700 dark:text-white dark:hover:text-royal-300 transition-colors"
          >
            {p.name}
          </Link>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[19px] font-extrabold tracking-tight text-ink-900 dark:text-white tabular-nums">
            {inr(p.budgetL)}
          </p>
          <p className="text-[11.5px] text-ink-400 dark:text-ink-500">sanctioned</p>
        </div>
      </div>

      {/* Status row */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={p.status} delayed={p.delayed} />
        <span className="text-[12px] text-ink-400 dark:text-ink-500">
          Approved {fmtDate(p.approvalDate)}
        </span>
        {p.riskFlags.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11.5px] font-semibold text-red-600 dark:bg-red-950/50 dark:text-red-400">
            <Icon name="alert" size={11} />
            {p.riskFlags.length} risk flag{p.riskFlags.length > 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Progress */}
      {p.progressPct > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[12px]">
            <span className="text-ink-500 dark:text-ink-400">
              {inr(p.spentL)} released · {p.paymentsCount} tranche{p.paymentsCount !== 1 ? "s" : ""}
            </span>
            <span className="font-semibold text-ink-700 dark:text-ink-200 tabular-nums">{p.progressPct}%</span>
          </div>
          <ProgressBar pct={p.progressPct} tone={p.delayed ? "red" : p.status === "Completed" ? "green" : "blue"} />
        </div>
      )}

      {/* AI summary */}
      <div className="mt-4 rounded-xl border border-royal-100 bg-royal-50/60 p-3.5 dark:border-royal-900/50 dark:bg-royal-950/30">
        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-royal-600 dark:text-royal-400">
          <Icon name="sparkles" size={12} /> AI Summary
        </p>
        <p className="text-[13.5px] leading-relaxed text-ink-700 dark:text-ink-300 line-clamp-3">
          {p.aiSummary}
        </p>
      </div>

      {/* Footer actions */}
      <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-3.5 dark:border-ink-800">
        <div className="flex items-center gap-1">
          <button
            onClick={() => toggleSaved(p.id)}
            aria-pressed={isSaved}
            aria-label={isSaved ? "Remove from saved" : "Save project"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-all active:scale-95 ${
              isSaved
                ? "text-gold-600 dark:text-gold-300"
                : "text-ink-500 hover:bg-ink-100 hover:text-ink-800 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-100"
            }`}
          >
            <Icon name="bookmark" size={15} fill={isSaved ? "currentColor" : "none"} />
            {isSaved ? "Saved" : "Save"}
          </button>
          <button
            onClick={share}
            aria-label="Share project"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-500 transition-all hover:bg-ink-100 hover:text-ink-800 active:scale-95 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-100"
          >
            <Icon name="share" size={15} /> Share
          </button>
        </div>
        <button
          onClick={() => navigate(`/project/${p.id}`)}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-royal-600 transition-all hover:bg-royal-50 active:scale-95 dark:text-royal-400 dark:hover:bg-royal-950/50"
        >
          View Details <Icon name="arrowRight" size={14} />
        </button>
      </div>

      {/* Contractor strip */}
      {contractor && (
        <p className="mt-2.5 truncate text-[11.5px] text-ink-400 dark:text-ink-500">
          Contractor: <span className="font-medium text-ink-500 dark:text-ink-400">{contractor.name}</span>
          {" · "}Updated {timeAgo(p.lastUpdate)}
        </p>
      )}
    </article>
  );
}
