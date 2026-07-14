import { Link, useNavigate, useParams } from "react-router-dom";
import { BengaluruMap } from "../components/BengaluruMap";
import { Icon } from "../components/icons";
import { Timeline } from "../components/Timeline";
import { Button, Pill, ProgressBar, StatusBadge } from "../components/ui";
import {
  CATEGORY_META, PROJECTS, contractorById, deptByShort, projectById,
} from "../data/mock";
import { fmtDate, inr, inrFull } from "../lib/format";
import { useApp } from "../state/AppState";

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { saved, toggleSaved, showToast } = useApp();
  const p = id ? projectById(id) : undefined;

  if (!p) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-ink-900 dark:text-white">Project not found</h1>
        <Link to="/feed" className="mt-4 inline-block font-semibold text-royal-600 hover:underline">← Back to feed</Link>
      </div>
    );
  }

  const meta = CATEGORY_META[p.category];
  const dept = deptByShort(p.deptShort);
  const contractor = contractorById(p.contractorId);
  const isSaved = saved.includes(p.id);
  const nearby = PROJECTS.filter((o) => o.zone === p.zone && o.id !== p.id).slice(0, 3);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied to clipboard");
    } catch {
      showToast(window.location.href);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumb + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13.5px] font-medium text-ink-500 hover:bg-ink-100 hover:text-ink-800 dark:text-ink-400 dark:hover:bg-ink-800"
        >
          <Icon name="arrowLeft" size={15} /> Back
        </button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon="bookmark" onClick={() => toggleSaved(p.id)}
            className={isSaved ? "!text-gold-600 dark:!text-gold-300" : ""}>
            {isSaved ? "Saved" : "Save"}
          </Button>
          <Button variant="secondary" icon="share" onClick={share}>Share</Button>
        </div>
      </div>

      {/* Hero card */}
      <header className="card mt-4 overflow-hidden">
        <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${meta.color}, ${meta.color}55)` }} />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-500 dark:text-ink-400">
                <Pill tone="blue">{p.category}</Pill>
                <span>{dept.full}</span>
                <span aria-hidden="true">·</span>
                <span>{p.area} · Ward {p.ward} · {p.zone} zone</span>
              </div>
              <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight text-ink-900 dark:text-white sm:text-4xl">
                {p.name}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <StatusBadge status={p.status} delayed={p.delayed} />
                <span className="text-[13px] text-ink-400">Tender {p.tenderNo}</span>
                <span className="text-[13px] text-ink-400">ID {p.id}</span>
              </div>
            </div>
            <div className="shrink-0 rounded-2xl bg-ink-900 px-6 py-5 text-white dark:bg-white dark:text-ink-900">
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-60">Sanctioned budget</p>
              <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular-nums">{inr(p.budgetL)}</p>
              <p className="mt-1.5 text-[12px] opacity-60 tabular-nums">{inrFull(p.budgetL)}</p>
            </div>
          </div>

          {/* Key stats strip */}
          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-ink-100 pt-6 dark:border-ink-800 sm:grid-cols-4">
            {[
              { t: "Released so far", v: inr(p.spentL), s: `${Math.round((p.spentL / p.budgetL) * 100)}% of budget` },
              { t: "Physical progress", v: `${p.progressPct}%`, s: p.delayed ? "Behind schedule" : "As per work order" },
              { t: "Approved on", v: fmtDate(p.approvalDate), s: "Administrative approval" },
              { t: "Target completion", v: fmtDate(p.expectedCompletion), s: p.status === "Completed" ? "Delivered" : "Per contract" },
            ].map((s) => (
              <div key={s.t}>
                <dt className="label-caps">{s.t}</dt>
                <dd className="mt-1.5 text-[18px] font-bold text-ink-900 dark:text-white">{s.v}</dd>
                <dd className={`text-[12px] ${s.s === "Behind schedule" ? "font-semibold text-red-600 dark:text-red-400" : "text-ink-400"}`}>{s.s}</dd>
              </div>
            ))}
          </dl>
          {p.progressPct > 0 && (
            <div className="mt-5">
              <ProgressBar pct={p.progressPct} tone={p.delayed ? "red" : p.status === "Completed" ? "green" : "blue"} />
            </div>
          )}
        </div>
      </header>

      {/* AI summary + risk flags */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2" aria-labelledby="ai-h">
          <h2 id="ai-h" className="flex items-center gap-2 text-[15px] font-bold text-ink-900 dark:text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-royal-600 text-white">
              <Icon name="sparkles" size={15} />
            </span>
            AI Summary
            <Pill tone="blue">generated from 6 documents</Pill>
          </h2>
          <p className="mt-4 text-[15px] leading-[1.75] text-ink-700 dark:text-ink-300">{p.aiSummary}</p>
          <p className="mt-4 text-[12px] text-ink-400">
            Summarised from the DPR, tender notice, work order and payment records. Always verify against the official documents below.
          </p>
        </section>

        <section className={`card p-6 ${p.riskFlags.length ? "border-red-200 dark:border-red-900/60" : ""}`} aria-labelledby="risk-h">
          <h2 id="risk-h" className="flex items-center gap-2 text-[15px] font-bold text-ink-900 dark:text-white">
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${p.riskFlags.length ? "bg-red-600 text-white" : "bg-civic-600 text-white"}`}>
              <Icon name={p.riskFlags.length ? "alert" : "shield"} size={15} />
            </span>
            Risk Flags
          </h2>
          {p.riskFlags.length === 0 ? (
            <p className="mt-4 text-[14px] leading-relaxed text-ink-500 dark:text-ink-400">
              No unusual patterns detected. Tendering, payments and progress all fall within expected ranges for this category.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {p.riskFlags.map((f) => (
                <li key={f} className="flex items-start gap-2.5 rounded-xl bg-red-50 p-3 text-[13.5px] font-medium leading-snug text-red-800 dark:bg-red-950/40 dark:text-red-300">
                  <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Timeline + right rail */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* Money trail */}
        <section className="card p-6 sm:p-8 lg:col-span-2" aria-labelledby="trail-h">
          <div className="flex items-center justify-between">
            <h2 id="trail-h" className="text-[19px] font-extrabold tracking-tight text-ink-900 dark:text-white">
              The Money Trail
            </h2>
            <Pill tone="green">{p.timeline.filter((e) => e.done).length}/{p.timeline.length} stages complete</Pill>
          </div>
          <p className="mt-1.5 text-[13.5px] text-ink-500 dark:text-ink-400">
            Budget → Tender → Contractor → Payments → Completion → Audit — every stage of this project's public money.
          </p>
          <div className="mt-8">
            <Timeline events={p.timeline} />
          </div>
        </section>

        <div className="space-y-5">
          {/* Map */}
          <section className="card overflow-hidden" aria-label="Project location">
            <div className="border-b border-ink-100 px-5 py-3.5 dark:border-ink-800">
              <h2 className="text-[14px] font-bold text-ink-900 dark:text-white">Location</h2>
              <p className="text-[12px] text-ink-400">{p.area} · Ward {p.ward}</p>
            </div>
            <BengaluruMap projects={[p]} compact height="h-56" />
            <Link
              to="/map"
              className="flex items-center justify-center gap-1.5 border-t border-ink-100 py-3 text-[13px] font-semibold text-royal-600 transition hover:bg-royal-50 dark:border-ink-800 dark:text-royal-400 dark:hover:bg-royal-950/40"
            >
              Open in city map <Icon name="external" size={13} />
            </Link>
          </section>

          {/* Budget breakdown */}
          <section className="card p-5" aria-labelledby="bd-h">
            <h2 id="bd-h" className="text-[14px] font-bold text-ink-900 dark:text-white">Budget breakdown</h2>
            <ul className="mt-4 space-y-3">
              {p.breakdown.map((b, i) => (
                <li key={b.label}>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-ink-600 dark:text-ink-300">{b.label}</span>
                    <span className="font-semibold text-ink-900 dark:text-white tabular-nums">
                      {inr((p.budgetL * b.pct) / 100)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${b.pct}%`,
                        background: ["#3c49e8", "#309865", "#e4af3c", "#ed721c", "#7f8ca4"][i % 5],
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Contractor */}
          <section className="card p-5" aria-labelledby="con-h">
            <h2 id="con-h" className="text-[14px] font-bold text-ink-900 dark:text-white">Contractor</h2>
            {contractor ? (
              <div className="mt-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-100 text-[15px] font-bold text-ink-600 dark:bg-ink-800 dark:text-ink-300">
                    {contractor.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] font-bold text-ink-900 dark:text-white">{contractor.name}</p>
                    <p className="text-[12px] text-ink-400">{contractor.city} · ID {contractor.id}</p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[
                    { t: "Active", v: String(contractor.activeProjects) },
                    { t: "On-time", v: `${contractor.onTimePct}%` },
                    { t: "Rating", v: contractor.rating.toFixed(1) },
                  ].map((s) => (
                    <div key={s.t} className="rounded-xl bg-ink-50 py-2.5 dark:bg-ink-800/60">
                      <dd className={`text-[15px] font-extrabold ${s.t === "On-time" && contractor.onTimePct < 65 ? "text-red-600 dark:text-red-400" : "text-ink-900 dark:text-white"}`}>{s.v}</dd>
                      <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-400">{s.t}</dt>
                    </div>
                  ))}
                </dl>
                <Link
                  to={`/search?q=${encodeURIComponent(contractor.name)}`}
                  className="mt-3.5 flex items-center justify-center gap-1 rounded-xl border border-ink-200 py-2 text-[13px] font-semibold text-ink-600 transition hover:border-royal-300 hover:text-royal-600 dark:border-ink-700 dark:text-ink-300"
                >
                  All projects by this contractor
                </Link>
              </div>
            ) : (
              <p className="mt-3 text-[13.5px] text-ink-500 dark:text-ink-400">
                Not yet awarded — contractor will appear here once the tender is finalised.
              </p>
            )}
          </section>

          {/* Department */}
          <section className="card p-5" aria-labelledby="dept-h">
            <h2 id="dept-h" className="text-[14px] font-bold text-ink-900 dark:text-white">Department</h2>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ backgroundColor: dept.color }}>
                <Icon name="landmark" size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-bold text-ink-900 dark:text-white">{dept.short}</p>
                <p className="truncate text-[12px] text-ink-400">{dept.full}</p>
              </div>
            </div>
            <p className="mt-3 text-[12.5px] text-ink-500 dark:text-ink-400">
              Accountable officer: {dept.head}. {PROJECTS.filter((x) => x.deptShort === dept.short).length} projects tracked under this department.
            </p>
          </section>
        </div>
      </div>

      {/* Documents */}
      <section className="card mt-5 p-6" aria-labelledby="docs-h">
        <h2 id="docs-h" className="text-[16px] font-bold text-ink-900 dark:text-white">Official documents</h2>
        <p className="mt-1 text-[13px] text-ink-500 dark:text-ink-400">Source records this project page is built from.</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {p.documents.map((d) => (
            <li key={d.name}>
              <button
                onClick={() => {}}
                className="flex w-full items-center gap-3 rounded-xl border border-ink-200 p-3.5 text-left transition-all hover:border-royal-300 hover:shadow-soft dark:border-ink-700 dark:hover:border-royal-700"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold ${
                  d.type === "PDF" ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                  : d.type === "XLSX" ? "bg-civic-50 text-civic-600 dark:bg-civic-950/50 dark:text-civic-400"
                  : "bg-royal-50 text-royal-600 dark:bg-royal-950/50 dark:text-royal-400"
                }`}>
                  {d.type}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold text-ink-800 dark:text-ink-100">{d.name}</span>
                  <span className="block text-[11.5px] text-ink-400">{fmtDate(d.date)} · {d.sizeKb > 1024 ? `${(d.sizeKb / 1024).toFixed(1)} MB` : `${d.sizeKb} KB`}</span>
                </span>
                <Icon name="download" size={15} className="shrink-0 text-ink-400" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Citizen comments placeholder */}
      <section className="card mt-5 p-6" aria-labelledby="cc-h">
        <div className="flex items-center justify-between">
          <h2 id="cc-h" className="text-[16px] font-bold text-ink-900 dark:text-white">Citizen voices</h2>
          <Pill tone="gold">Coming soon</Pill>
        </div>
        <div className="mt-5 rounded-2xl border-2 border-dashed border-ink-200 p-8 text-center dark:border-ink-700">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-100 text-ink-400 dark:bg-ink-800">
            <Icon name="megaphone" size={20} />
          </span>
          <p className="mt-3 text-[15px] font-semibold text-ink-700 dark:text-ink-200">
            Ground reports from people who live here
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-[13.5px] text-ink-500 dark:text-ink-400">
            Verified citizens will soon be able to post photos, ratings and issue reports on this project — closing the loop between paperwork and reality.
          </p>
          <button className="mt-4 rounded-xl bg-ink-100 px-4 py-2 text-[13px] font-semibold text-ink-500 dark:bg-ink-800 dark:text-ink-400" disabled>
            Notify me when it opens
          </button>
        </div>
      </section>

      {/* Nearby projects */}
      {nearby.length > 0 && (
        <section className="mt-10" aria-labelledby="nearby-h">
          <h2 id="nearby-h" className="text-[18px] font-extrabold tracking-tight text-ink-900 dark:text-white">
            More in the {p.zone} zone
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {nearby.map((n) => (
              <Link key={n.id} to={`/project/${n.id}`} className="card card-hover block p-5">
                <p className="text-[12px] font-semibold text-ink-400">{n.deptShort} · {n.area}</p>
                <p className="mt-1 line-clamp-2 text-[14.5px] font-bold text-ink-900 dark:text-white">{n.name}</p>
                <div className="mt-3 flex items-center justify-between">
                  <StatusBadge status={n.status} delayed={n.delayed} />
                  <span className="text-[15px] font-extrabold text-ink-900 dark:text-white tabular-nums">{inr(n.budgetL)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
