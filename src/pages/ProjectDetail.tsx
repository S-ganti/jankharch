import { Link, useNavigate, useParams } from "react-router-dom";
import { BengaluruMap } from "../components/BengaluruMap";
import { Icon } from "../components/icons";
import { Timeline } from "../components/Timeline";
import { StatusBadge } from "../components/ui";
import { PROJECTS, contractorById, deptByShort, projectById } from "../data/mock";
import { fmtDate, inr, inrFull } from "../lib/format";
import { useApp } from "../state/AppState";

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { saved, toggleSaved, showToast } = useApp();
  const project = id ? projectById(id) : undefined;

  if (!project) return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <p className="editorial-kicker justify-center before:hidden">Record unavailable</p>
      <h1 className="mt-4 font-display text-5xl font-semibold text-ink-900 dark:text-white">We could not find that project.</h1>
      <Link to="/feed" className="mt-8 inline-flex min-h-11 items-center bg-ink-900 px-5 text-sm font-bold text-white">Return to city ledger</Link>
    </div>
  );

  const contractor = contractorById(project.contractorId);
  const department = deptByShort(project.deptShort);
  const watching = saved.includes(project.id);
  const releasedPct = project.budgetL ? Math.round((project.spentL / project.budgetL) * 100) : 0;
  const completeStages = project.timeline.filter((event) => event.done).length;
  const nearby = PROJECTS.filter((item) => item.zone === project.zone && item.id !== project.id).slice(0, 3);

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); showToast("Project link copied"); }
    catch { showToast(window.location.href); }
  };

  return (
    <div>
      <div className="border-b border-ink-300 bg-[#fffdf8] dark:border-ink-800 dark:bg-ink-950">
        <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button onClick={() => navigate(-1)} className="inline-flex min-h-11 items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-ink-600 hover:text-royal-700 dark:text-ink-300"><Icon name="arrowLeft" size={14} /> Back to results</button>
            <div className="flex gap-2">
              <button onClick={() => toggleSaved(project.id)} aria-pressed={watching} className={`inline-flex min-h-11 items-center gap-2 border px-4 text-[11px] font-bold ${watching ? "border-saffron-500 bg-saffron-50 text-saffron-800 dark:bg-saffron-900/20 dark:text-saffron-300" : "border-ink-300 text-ink-700 dark:border-ink-700 dark:text-ink-200"}`}><Icon name="bookmark" size={14} fill={watching ? "currentColor" : "none"} /> {watching ? "Watching" : "Watch project"}</button>
              <button onClick={share} className="inline-flex min-h-11 items-center gap-2 border border-ink-300 px-4 text-[11px] font-bold text-ink-700 dark:border-ink-700 dark:text-ink-200"><Icon name="share" size={14} /> Share</button>
            </div>
          </div>
        </div>
      </div>

      <header className="border-b border-ink-300 bg-ink-900 text-white dark:border-ink-800">
        <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[1fr_390px]">
          <div className="px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.13em] text-ink-300">
              <span className="bg-saffron-400 px-2 py-1 text-ink-950">{project.category}</span>
              <span>{project.deptShort}</span><span>/</span><span>{project.area}</span><span>/</span><span>Ward {project.ward}</span>
            </div>
            <h1 className="mt-6 max-w-4xl font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl">{project.name}</h1>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <StatusBadge status={project.status} delayed={project.delayed} />
              <span className="text-[11px] font-bold text-ink-300">Tender {project.tenderNo}</span>
              <span className="text-[11px] font-bold text-ink-300">Record {project.id}</span>
            </div>
          </div>
          <div className="border-t border-white/15 bg-[#fffdf8] p-6 text-ink-900 lg:border-l lg:border-t-0 lg:p-8 dark:bg-ink-925 dark:text-white">
            <p className="data-label">Sanctioned public value</p>
            <p className="mt-2 font-display text-5xl font-semibold tracking-tight sm:text-6xl">{inr(project.budgetL)}</p>
            <p className="mt-2 text-[11px] font-bold text-ink-500 dark:text-ink-400">{inrFull(project.budgetL)}</p>
            <div className="mt-7 border-t border-ink-300 pt-5 dark:border-ink-700">
              <div className="flex justify-between text-[10px] font-bold text-ink-500 dark:text-ink-400"><span>{releasedPct}% funds released</span><span>{project.progressPct}% physical work</span></div>
              <div className="relative mt-3 h-3 bg-ink-100 dark:bg-ink-800">
                <span className={`absolute inset-y-0 left-0 ${project.delayed ? "bg-red-600" : "bg-civic-500"}`} style={{ width: `${project.progressPct}%` }} />
                <span className="absolute inset-y-[-4px] w-px bg-ink-900 dark:bg-white" style={{ left: `${Math.min(releasedPct, 100)}%` }} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <section className="grid gap-8 lg:grid-cols-[1fr_340px]" aria-labelledby="brief-heading">
          <div className="border-l-4 border-saffron-400 bg-[#fffdf8] p-6 shadow-soft sm:p-8 dark:bg-ink-925">
            <div className="flex flex-wrap items-center gap-3">
              <p className="editorial-kicker before:hidden" id="brief-heading"><Icon name="sparkles" size={14} /> Citizen brief</p>
              <span className="border border-civic-300 bg-civic-50 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-civic-700 dark:bg-civic-950/40 dark:text-civic-300">Based on {project.documents.length} source records</span>
            </div>
            <p className="mt-5 font-display text-[25px] leading-[1.45] text-ink-900 dark:text-white sm:text-[29px]">{project.aiSummary}</p>
            <p className="mt-5 text-[10px] font-bold leading-5 text-ink-500 dark:text-ink-400">Machine-generated explanation. Verify material decisions, dates and figures against the original records below.</p>
          </div>

          <aside className={`border-t-4 p-6 ${project.riskFlags.length ? "border-red-600 bg-red-50 dark:bg-red-950/30" : "border-civic-500 bg-civic-50 dark:bg-civic-950/30"}`} aria-labelledby="signals-heading">
            <h2 id="signals-heading" className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.13em] text-ink-900 dark:text-white"><Icon name={project.riskFlags.length ? "alert" : "shield"} size={15} /> Accountability signals</h2>
            {project.riskFlags.length ? <ul className="mt-5 space-y-3">{project.riskFlags.map((flag) => <li key={flag} className="border-b border-red-200 pb-3 text-[12px] font-bold leading-5 text-red-900 last:border-0 dark:border-red-900 dark:text-red-200">{flag}</li>)}</ul> : <p className="mt-5 text-[12px] leading-6 text-civic-900 dark:text-civic-200">No unusual tender, payment or schedule pattern is detected in the illustrative record.</p>}
          </aside>
        </section>

        <section className="mt-10 grid gap-px overflow-hidden border border-ink-400 bg-ink-400 sm:grid-cols-2 lg:grid-cols-4" aria-label="Project facts">
          {[
            ["Released so far", inr(project.spentL), `${releasedPct}% of sanctioned value`],
            ["Physical progress", `${project.progressPct}%`, project.delayed ? "Behind contracted schedule" : "Reported progress"],
            ["Approved", fmtDate(project.approvalDate), "Administrative approval"],
            ["Target completion", fmtDate(project.expectedCompletion), project.status === "Completed" ? "Reported delivered" : "Per work order"],
          ].map(([label, value, note]) => <dl key={label} className="bg-[#fffdf8] p-5 dark:bg-ink-925"><dt className="data-label">{label}</dt><dd className="mt-2 font-display text-2xl font-semibold text-ink-900 dark:text-white">{value}</dd><dd className={`mt-1 text-[10px] font-bold ${note.includes("Behind") ? "text-red-700 dark:text-red-300" : "text-ink-500 dark:text-ink-400"}`}>{note}</dd></dl>)}
        </section>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          <section aria-labelledby="trail-heading">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink-900 pb-4 dark:border-saffron-400">
              <div><p className="editorial-kicker">Lifecycle evidence</p><h2 id="trail-heading" className="mt-2 font-display text-4xl font-semibold text-ink-900 dark:text-white">The money trail</h2></div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-civic-700 dark:text-civic-300">{completeStages}/{project.timeline.length} stages recorded</span>
            </div>
            <div className="mt-7"><Timeline events={project.timeline} /></div>
          </section>

          <aside className="space-y-6">
            <section className="overflow-hidden border border-ink-300 bg-[#fffdf8] dark:border-ink-700 dark:bg-ink-925">
              <div className="border-b border-ink-300 px-5 py-4 dark:border-ink-700"><p className="data-label">Project location</p><h2 className="mt-1 font-display text-xl font-semibold text-ink-900 dark:text-white">{project.area} · Ward {project.ward}</h2></div>
              <BengaluruMap projects={[project]} compact height="h-60" />
              <Link to="/map" className="flex min-h-11 items-center justify-center gap-2 border-t border-ink-300 text-[10px] font-extrabold uppercase tracking-wider text-royal-700 dark:border-ink-700 dark:text-royal-300">View on ward map <Icon name="external" size={13} /></Link>
            </section>

            <section className="border border-ink-300 bg-[#fffdf8] p-5 dark:border-ink-700 dark:bg-ink-925">
              <p className="data-label">Implementing agency</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink-900 dark:text-white">{department.short}</h2>
              <p className="mt-1 text-[11px] leading-5 text-ink-500 dark:text-ink-400">{department.full}<br />Accountable officer: {department.head}</p>
            </section>

            <section className="border border-ink-300 bg-[#fffdf8] p-5 dark:border-ink-700 dark:bg-ink-925">
              <p className="data-label">Awarded contractor</p>
              {contractor ? <><h2 className="mt-2 font-display text-xl font-semibold text-ink-900 dark:text-white">{contractor.name}</h2><p className="mt-1 text-[11px] text-ink-500 dark:text-ink-400">{contractor.city} · Vendor {contractor.id}</p><div className="mt-4 grid grid-cols-3 gap-px bg-ink-300 dark:bg-ink-700">{[["Active", contractor.activeProjects], ["On time", `${contractor.onTimePct}%`], ["Rating", contractor.rating.toFixed(1)]].map(([label, value]) => <dl key={label} className="bg-[#fffdf8] p-2 text-center dark:bg-ink-925"><dd className="text-sm font-extrabold text-ink-900 dark:text-white">{value}</dd><dt className="text-[8px] font-bold uppercase text-ink-500">{label}</dt></dl>)}</div></> : <p className="mt-3 text-[12px] text-ink-500">Not yet awarded.</p>}
            </section>

            <section className="border border-ink-300 bg-[#fffdf8] p-5 dark:border-ink-700 dark:bg-ink-925">
              <p className="data-label">Budget composition</p>
              <ul className="mt-4 space-y-3">{project.breakdown.map((item) => <li key={item.label}><div className="flex justify-between text-[10px] font-bold text-ink-600 dark:text-ink-300"><span>{item.label}</span><span>{item.pct}%</span></div><div className="mt-1 h-1.5 bg-ink-100 dark:bg-ink-800"><span className="block h-full bg-royal-600" style={{ width: `${item.pct}%` }} /></div></li>)}</ul>
            </section>
          </aside>
        </div>

        <section className="mt-12" aria-labelledby="documents-heading">
          <div className="border-b-2 border-ink-900 pb-4 dark:border-saffron-400"><p className="editorial-kicker">Primary evidence</p><h2 id="documents-heading" className="mt-2 font-display text-4xl font-semibold text-ink-900 dark:text-white">Official source records</h2><p className="mt-2 text-[11px] text-ink-500 dark:text-ink-400">The documents used to construct this public ledger entry.</p></div>
          <ul className="mt-5 divide-y divide-ink-300 border-y border-ink-300 dark:divide-ink-700 dark:border-ink-700">
            {project.documents.map((document, index) => (
              <li key={document.name}>
                <button onClick={() => showToast("Source preview is illustrative in this MVP")} className="grid min-h-[72px] w-full grid-cols-[44px_1fr_auto] items-center gap-4 px-3 text-left transition hover:bg-[#fffdf8] dark:hover:bg-ink-925 sm:px-5">
                  <span className="grid h-10 place-items-center border border-ink-300 text-[9px] font-extrabold text-red-700 dark:border-ink-700 dark:text-red-300">{document.type}</span>
                  <span><span className="block text-[12px] font-extrabold text-ink-900 dark:text-white">{index + 1}. {document.name}</span><span className="mt-1 block text-[10px] font-bold text-ink-500 dark:text-ink-400">Filed {fmtDate(document.date)} · {document.sizeKb > 1024 ? `${(document.sizeKb / 1024).toFixed(1)} MB` : `${document.sizeKb} KB`}</span></span>
                  <span className="inline-flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-wider text-royal-700 dark:text-royal-300">Preview <Icon name="external" size={13} /></span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {nearby.length > 0 && <section className="mt-14"><p className="editorial-kicker">Same zone</p><h2 className="mt-2 font-display text-4xl font-semibold text-ink-900 dark:text-white">More records from {project.zone}</h2><div className="mt-5 grid gap-px border border-ink-300 bg-ink-300 sm:grid-cols-3 dark:border-ink-700 dark:bg-ink-700">{nearby.map((item) => <Link key={item.id} to={`/project/${item.id}`} className="bg-[#fffdf8] p-5 transition hover:bg-ink-50 dark:bg-ink-925 dark:hover:bg-ink-900"><p className="data-label">{item.deptShort} · {item.area}</p><h3 className="mt-3 font-display text-xl font-semibold leading-tight text-ink-900 dark:text-white">{item.name}</h3><div className="mt-5 flex items-center justify-between"><StatusBadge status={item.status} delayed={item.delayed} /><span className="font-display text-lg font-semibold text-ink-900 dark:text-white">{inr(item.budgetL)}</span></div></Link>)}</div></section>}
      </main>
    </div>
  );
}
