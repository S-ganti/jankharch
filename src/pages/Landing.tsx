import { Link } from "react-router-dom";
import { BengaluruMap } from "../components/BengaluruMap";
import { Footer } from "../components/Shell";
import { Icon } from "../components/icons";
import { ProjectCard } from "../components/ProjectCard";
import { CITY_STATS, PROJECTS } from "../data/mock";
import { inr } from "../lib/format";

const SIGNALS = [
  { label: "Projects tracked", value: CITY_STATS.projects.toLocaleString("en-IN"), note: `${CITY_STATS.wards} wards represented` },
  { label: "Public value mapped", value: `₹${CITY_STATS.totalCr.toLocaleString("en-IN")} Cr`, note: "across four agencies" },
  { label: "Delayed works", value: String(CITY_STATS.delayed), note: "need citizen attention" },
  { label: "Records flagged", value: String(CITY_STATS.flagged), note: "by automated checks" },
];

export default function Landing() {
  const lead = PROJECTS.find((project) => project.riskFlags.length > 0) ?? PROJECTS[0];

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-300 bg-[#fffdf8] dark:border-ink-800 dark:bg-ink-950">
        <div className="absolute inset-y-0 right-0 hidden w-[47%] paper-grid lg:block" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1440px] lg:grid-cols-[0.92fr_1.08fr]">
          <div className="px-5 py-14 sm:px-8 sm:py-20 lg:px-12 lg:py-24 xl:px-20">
            <p className="editorial-kicker animate-fade-up">Bengaluru edition · Updated daily</p>
            <h1 className="animate-fade-up mt-7 max-w-3xl font-display text-[48px] font-semibold leading-[0.96] tracking-[-0.045em] text-ink-900 dark:text-white sm:text-7xl lg:text-[76px]" style={{ animationDelay: "70ms" }}>
              Your city spends.<br />
              <span className="italic text-royal-700 dark:text-royal-300">You should know how.</span>
            </h1>
            <p className="animate-fade-up mt-7 max-w-xl text-[16px] leading-7 text-ink-600 dark:text-ink-300 sm:text-lg" style={{ animationDelay: "140ms" }}>
              JanKharch turns scattered tenders, budgets and work orders into a public ledger you can understand—project by project, ward by ward.
            </p>
            <div className="animate-fade-up mt-9 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "210ms" }}>
              <Link to="/onboarding" className="inline-flex min-h-12 items-center justify-center gap-2 bg-ink-900 px-6 text-[13px] font-extrabold uppercase tracking-[0.1em] text-white transition hover:bg-royal-800 dark:bg-saffron-400 dark:text-ink-950 dark:hover:bg-saffron-300">
                Show spending near me <Icon name="arrowRight" size={16} />
              </Link>
              <Link to="/feed" className="inline-flex min-h-12 items-center justify-center gap-2 border border-ink-400 px-6 text-[13px] font-extrabold uppercase tracking-[0.1em] text-ink-800 transition hover:bg-ink-100 dark:border-ink-600 dark:text-white dark:hover:bg-ink-800">
                Browse city ledger
              </Link>
            </div>
            <p className="mt-7 flex items-center gap-2 text-[11px] font-semibold text-ink-500 dark:text-ink-400">
              <Icon name="shield" size={14} className="text-civic-600" /> Every summary points back to its source document.
            </p>
          </div>

          <div className="relative min-h-[500px] border-t border-ink-300 bg-royal-950 lg:border-l lg:border-t-0 dark:border-ink-800">
            <BengaluruMap projects={PROJECTS.slice(0, 70)} compact height="h-[500px] lg:h-full lg:min-h-[650px]" />
            <div className="absolute left-4 top-4 border border-white/20 bg-ink-950/90 px-4 py-3 text-white backdrop-blur sm:left-6 sm:top-6">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-saffron-300">Live city view</p>
              <p className="mt-1 font-display text-xl">Bengaluru public works</p>
            </div>
            <Link to={`/project/${lead.id}`} className="absolute bottom-4 left-4 right-4 block border-l-4 border-saffron-400 bg-[#fffdf8]/95 p-4 shadow-pop backdrop-blur transition hover:-translate-y-1 sm:bottom-6 sm:left-6 sm:right-auto sm:w-[390px] dark:bg-ink-925/95">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="data-label text-red-700 dark:text-red-300">Attention required · Ward {lead.ward}</p>
                  <p className="mt-1 font-display text-lg font-semibold leading-tight text-ink-900 dark:text-white">{lead.name}</p>
                </div>
                <span className="shrink-0 text-lg font-extrabold text-ink-900 dark:text-white">{inr(lead.budgetL)}</span>
              </div>
              <p className="mt-3 flex items-center justify-between text-[11px] font-bold text-ink-500 dark:text-ink-400">
                {lead.area} · {lead.status}<span className="text-royal-700 dark:text-royal-300">Open record →</span>
              </p>
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-ink-300 bg-ink-900 text-white dark:border-ink-800" aria-label="Bengaluru spending snapshot">
        <dl className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-white/15 sm:grid-cols-4 sm:divide-y-0">
          {SIGNALS.map((signal) => (
            <div key={signal.label} className="p-5 sm:p-7">
              <dt className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-ink-300">{signal.label}</dt>
              <dd className="mt-2 font-display text-3xl font-semibold text-white">{signal.value}</dd>
              <dd className="mt-1 text-[10px] font-medium text-ink-400">{signal.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-5 border-b-2 border-ink-900 pb-5 dark:border-saffron-400 sm:flex-row sm:items-end">
          <div>
            <p className="editorial-kicker">Today in the ledger</p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink-900 dark:text-white sm:text-5xl">What changed near citizens</h2>
          </div>
          <Link to="/feed" className="inline-flex min-h-11 items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-royal-700 hover:gap-3 dark:text-royal-300">
            View all updates <Icon name="arrowRight" size={15} />
          </Link>
        </div>
        <div className="mt-7 grid gap-5 lg:grid-cols-3">
          {PROJECTS.slice(0, 3).map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}
        </div>
      </section>

      <section className="border-y border-ink-300 bg-[#ece6d9] dark:border-ink-800 dark:bg-ink-925">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-24">
          <div>
            <p className="editorial-kicker">One record, full context</p>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-tight text-ink-900 dark:text-white sm:text-5xl">From announcement to accountability.</h2>
            <p className="mt-5 max-w-md text-[14px] leading-7 text-ink-600 dark:text-ink-300">Government information arrives as fragments. JanKharch connects those fragments into one traceable story.</p>
          </div>
          <ol className="grid gap-px overflow-hidden border border-ink-400 bg-ink-400 sm:grid-cols-2">
            {[
              ["01", "Find your place", "Choose a ward, PIN code or neighbourhood."],
              ["02", "Read what changed", "See approvals, tenders, payments and delays in plain language."],
              ["03", "Trace the money", "Follow budget, contractor, progress and payment milestones."],
              ["04", "Check the evidence", "Open the exact public document behind every claim."],
            ].map(([step, title, body]) => (
              <li key={step} className="min-h-48 bg-[#fffdf8] p-6 dark:bg-ink-950">
                <span className="font-display text-4xl font-semibold text-saffron-600 dark:text-saffron-300">{step}</span>
                <h3 className="mt-8 text-[15px] font-extrabold text-ink-900 dark:text-white">{title}</h3>
                <p className="mt-2 text-[12px] leading-6 text-ink-500 dark:text-ink-400">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-20 text-center sm:px-6 lg:px-8">
        <p className="editorial-kicker justify-center before:hidden">Your city · Your money · Your right to know</p>
        <h2 className="mx-auto mt-4 max-w-4xl font-display text-5xl font-semibold leading-[1.02] tracking-tight text-ink-900 dark:text-white sm:text-7xl">Start with the street outside your door.</h2>
        <Link to="/onboarding" className="mt-8 inline-flex min-h-12 items-center gap-2 bg-saffron-400 px-7 text-[13px] font-extrabold uppercase tracking-wider text-ink-950 transition hover:bg-saffron-300">
          Set my Bengaluru location <Icon name="mapPin" size={15} />
        </Link>
      </section>
      <Footer />
    </>
  );
}
