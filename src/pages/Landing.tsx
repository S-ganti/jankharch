import { Link } from "react-router-dom";
import { BengaluruMap } from "../components/BengaluruMap";
import { Footer } from "../components/Shell";
import { Icon, type IconName } from "../components/icons";
import { AnimatedCounter, Reveal, SectionHeading, StatusBadge } from "../components/ui";
import { CITY_STATS, PROJECTS, STAGES } from "../data/mock";
import { inr } from "../lib/format";

const FEATURES: { icon: IconName; title: string; body: string; tone: string }[] = [
  {
    icon: "route",
    title: "The full money trail",
    body: "Budget → approval → tender → contractor → payments → completion. Every stage of every rupee, connected end-to-end.",
    tone: "text-royal-600 bg-royal-50 dark:bg-royal-950/60 dark:text-royal-400",
  },
  {
    icon: "sparkles",
    title: "AI that reads the paperwork",
    body: "Tender documents, work orders and payment vouchers — parsed and summarised into plain language you can act on.",
    tone: "text-civic-600 bg-civic-50 dark:bg-civic-950/60 dark:text-civic-400",
  },
  {
    icon: "radar",
    title: "Risk flags, automatically",
    body: "Single-bidder tenders, payments ahead of progress, 90-day silent sites. Our models surface the patterns auditors look for.",
    tone: "text-red-600 bg-red-50 dark:bg-red-950/50 dark:text-red-400",
  },
  {
    icon: "mapPin",
    title: "Hyperlocal by default",
    body: "Set your ward once. Your feed shows the road, park and pipeline money being spent within walking distance of home.",
    tone: "text-saffron-600 bg-saffron-50 dark:bg-saffron-900/30 dark:text-saffron-400",
  },
  {
    icon: "bell",
    title: "Alerts that matter",
    body: "New tenders in your area, payment releases, delays past deadline — pushed to you the moment records change.",
    tone: "text-gold-600 bg-gold-100 dark:bg-gold-700/20 dark:text-gold-300",
  },
  {
    icon: "shield",
    title: "Built on public records",
    body: "Everything links back to official documents — e-procurement notices, work orders, measurement books, audit reports.",
    tone: "text-ink-700 bg-ink-100 dark:bg-ink-800 dark:text-ink-300",
  },
];

const HOW = [
  {
    step: "01",
    title: "Pick your neighbourhood",
    body: "Use GPS, your ward number, PIN code or area name. JanKharch instantly maps the public projects around you.",
    icon: "gps" as IconName,
  },
  {
    step: "02",
    title: "Scroll the spending feed",
    body: "Government spending, presented like a social feed — budgets, contractors, timelines and AI summaries per project.",
    icon: "compass" as IconName,
  },
  {
    step: "03",
    title: "Follow the money trail",
    body: "Open any project to trace every stage from budget allocation to completion certificate, with official documents attached.",
    icon: "route" as IconName,
  },
  {
    step: "04",
    title: "Act on what you see",
    body: "Save projects, follow areas, subscribe to alerts, and flag issues when the ground reality doesn't match the paperwork.",
    icon: "megaphone" as IconName,
  },
];

export default function Landing() {
  const tickerProjects = PROJECTS.slice(0, 14);
  const feedPreview = PROJECTS.slice(0, 3);

  return (
    <>
      {/* ------------------------------------------------ HERO */}
      <section className="hero-mesh relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-24 lg:pt-20">
          <div>
            <p className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-civic-200 bg-civic-50/80 px-3.5 py-1.5 text-[12.5px] font-semibold text-civic-700 dark:border-civic-900 dark:bg-civic-950/60 dark:text-civic-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-civic-500 opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-civic-500" />
              </span>
              India's first AI-powered citizen transparency platform
            </p>
            <h1
              className="animate-fade-up mt-6 text-[42px] font-extrabold leading-[1.04] tracking-[-0.03em] text-ink-900 dark:text-white sm:text-6xl lg:text-[64px]"
              style={{ animationDelay: "90ms" }}
            >
              Know Where Your{" "}
              <span className="font-display italic font-medium text-royal-600 dark:text-royal-400">
                Tax Money
              </span>{" "}
              Goes.
            </h1>
            <p
              className="animate-fade-up mt-6 max-w-lg text-[17px] leading-relaxed text-ink-500 dark:text-ink-400"
              style={{ animationDelay: "180ms" }}
            >
              JanKharch traces every public rupee in Bengaluru — from budget
              line to completion certificate — and explains it in language
              anyone can understand.
            </p>
            <div
              className="animate-fade-up mt-8 flex flex-wrap items-center gap-3"
              style={{ animationDelay: "270ms" }}
            >
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-6 py-3.5 text-[15px] font-semibold text-white shadow-lift transition-all hover:bg-royal-700 hover:shadow-glow-royal active:scale-[0.98]"
              >
                Explore my neighbourhood <Icon name="arrowRight" size={16} />
              </Link>
              <Link
                to="/feed"
                className="inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white/80 px-6 py-3.5 text-[15px] font-semibold text-ink-700 backdrop-blur transition-all hover:border-ink-300 hover:shadow-soft active:scale-[0.98] dark:border-ink-700 dark:bg-ink-900/80 dark:text-ink-200"
              >
                Browse the feed
              </Link>
            </div>

            {/* Counters */}
            <dl
              className="animate-fade-up mt-12 grid max-w-md grid-cols-3 gap-6"
              style={{ animationDelay: "360ms" }}
            >
              {[
                { v: CITY_STATS.totalCr, prefix: "₹", suffix: " Cr", label: "public money tracked" },
                { v: CITY_STATS.projects, prefix: "", suffix: "", label: "live projects mapped" },
                { v: CITY_STATS.flagged, prefix: "", suffix: "", label: "AI risk flags raised" },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="text-[26px] font-extrabold tracking-tight text-ink-900 dark:text-white sm:text-3xl">
                    <AnimatedCounter value={s.v} prefix={s.prefix} suffix={s.suffix} />
                  </dd>
                  <dd className="mt-1 text-[12.5px] leading-tight text-ink-400 dark:text-ink-500">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Hero map */}
          <div className="animate-scale-in relative" style={{ animationDelay: "200ms" }}>
            <div className="card overflow-hidden shadow-pop">
              <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3 dark:border-ink-800">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-700 dark:text-ink-200">
                  <Icon name="layers" size={15} className="text-royal-500" />
                  Bengaluru · live project map
                </p>
                <Link to="/map" className="text-[12.5px] font-semibold text-royal-600 hover:underline dark:text-royal-400">
                  Open full map →
                </Link>
              </div>
              <BengaluruMap projects={PROJECTS.slice(0, 60)} compact height="h-[380px] sm:h-[430px]" />
            </div>
            {/* Floating glass stat */}
            <div className="glass absolute -bottom-5 left-5 hidden rounded-2xl px-4 py-3 shadow-lift sm:block animate-fade-up" style={{ animationDelay: "600ms" }}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">This quarter</p>
              <p className="text-[20px] font-extrabold text-ink-900 dark:text-white">
                <AnimatedCounter value={CITY_STATS.spentCr} prefix="₹" suffix=" Cr" />
              </p>
              <p className="text-[12px] text-civic-600 dark:text-civic-400 font-medium">released to contractors</p>
            </div>
          </div>
        </div>

        {/* Live ticker */}
        <div className="border-y border-ink-100 bg-white/60 backdrop-blur dark:border-ink-800 dark:bg-ink-925/60">
          <div className="relative overflow-hidden py-3" aria-hidden="true">
            <div className="flex w-max animate-ticker gap-8 whitespace-nowrap px-4 [animation-play-state:running] hover:[animation-play-state:paused]">
              {[...tickerProjects, ...tickerProjects].map((p, i) => (
                <Link
                  key={`${p.id}-${i}`}
                  to={`/project/${p.id}`}
                  className="flex items-center gap-2.5 text-[13px] text-ink-500 transition-colors hover:text-royal-600 dark:text-ink-400"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-civic-500" />
                  <span className="font-semibold text-ink-700 dark:text-ink-200">{inr(p.budgetL)}</span>
                  {p.name}
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-medium dark:bg-ink-800">{p.status}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ FEED PREVIEW */}
      <section className="mx-auto max-w-7xl overflow-x-clip px-4 py-20 sm:px-6 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <SectionHeading
              eyebrow="The Spending Feed"
              title={<>Public spending, readable as your social feed</>}
              sub="No PDFs, no portals, no RTI queues. Every sanctioned project near you becomes a card — budget, contractor, status and an AI summary in plain language."
            />
            <ul className="mt-8 space-y-3.5">
              {["Distance-aware: sorted by what's near you", "AI summaries generated from official documents", "Save, share and follow any project"].map((t) => (
                <li key={t} className="flex items-start gap-3 text-[14.5px] text-ink-600 dark:text-ink-300">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-civic-100 text-civic-700 dark:bg-civic-950 dark:text-civic-400">
                    <Icon name="check" size={11} strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <Link
              to="/feed"
              className="mt-8 inline-flex items-center gap-2 text-[15px] font-semibold text-royal-600 hover:gap-3 transition-all dark:text-royal-400"
            >
              Open the live feed <Icon name="arrowRight" size={16} />
            </Link>
          </Reveal>

          <div className="relative">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-royal-100/70 via-transparent to-civic-100/70 dark:from-royal-950/40 dark:to-civic-950/40 sm:-inset-6" aria-hidden="true" />
            <div className="relative space-y-4">
              {feedPreview.map((p, i) => (
                <Reveal key={p.id} delay={i * 120}>
                  <Link
                    to={`/project/${p.id}`}
                    className={`card card-hover block p-5 ${i === 1 ? "sm:ml-8" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink-400 dark:text-ink-500">
                          {p.deptShort} · {p.area} · Ward {p.ward}
                        </p>
                        <p className="mt-0.5 truncate text-[15px] font-bold text-ink-900 dark:text-white">
                          {p.name}
                        </p>
                      </div>
                      <span className="shrink-0 text-[17px] font-extrabold text-ink-900 dark:text-white tabular-nums">
                        {inr(p.budgetL)}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <StatusBadge status={p.status} delayed={p.delayed} />
                      <span className="flex items-center gap-1 text-[12px] font-medium text-royal-600 dark:text-royal-400">
                        <Icon name="sparkles" size={12} /> AI summarised
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ MONEY TRAIL STRIP */}
      <section className="border-y border-ink-100 bg-white py-16 dark:border-ink-800 dark:bg-ink-925">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <SectionHeading
              center
              eyebrow="The Operating System"
              title="One connected trail for every rupee"
              sub="JanKharch links ten stages of public spending into a single, auditable chain — the first layer of India's public money operating system."
            />
          </Reveal>
          <Reveal delay={150}>
            <div className="mt-12 overflow-x-auto pb-4 [scrollbar-width:thin]">
              <ol className="flex min-w-max items-center gap-0 px-2">
                {STAGES.map((s, i) => (
                  <li key={s} className="flex items-center">
                    <div className="flex w-32 flex-col items-center gap-2.5 text-center">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl text-[13px] font-bold ${
                          i < 5
                            ? "bg-royal-600 text-white"
                            : i < 8
                              ? "bg-civic-600 text-white"
                              : "bg-gold-400 text-ink-900"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="text-[12px] font-semibold leading-tight text-ink-600 dark:text-ink-300">
                        {s}
                      </span>
                    </div>
                    {i < STAGES.length - 1 && (
                      <span className="mx-0.5 h-px w-8 shrink-0 bg-gradient-to-r from-ink-300 to-ink-200 dark:from-ink-600 dark:to-ink-700" aria-hidden="true" />
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------ FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <Reveal>
          <SectionHeading
            center
            eyebrow="Why JanKharch"
            title="Transparency that actually works"
            sub="Designed for citizens, journalists, RWAs and honest officials alike."
          />
        </Reveal>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 110}>
              <div className="card card-hover h-full p-6">
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.tone}`}>
                  <Icon name={f.icon} size={20} />
                </span>
                <h3 className="mt-4 text-[16.5px] font-bold text-ink-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-500 dark:text-ink-400">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ HOW IT WORKS */}
      <section className="relative overflow-hidden border-y border-ink-100 bg-ink-900 py-20 dark:border-ink-800 dark:bg-ink-925 lg:py-28">
        <div className="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" style={{
          background: "radial-gradient(50rem 26rem at 80% 0%, rgba(94,110,245,0.25), transparent 60%), radial-gradient(40rem 24rem at 10% 100%, rgba(82,180,129,0.18), transparent 60%)",
        }} />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <p className="label-caps mb-3 !text-royal-300">How it works</p>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                From "where does my money go?" to an answer in four steps
              </h2>
            </div>
          </Reveal>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW.map((h, i) => (
              <Reveal key={h.step} delay={i * 110}>
                <div className="group relative h-full rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur transition-all duration-300 hover:border-royal-400/40 hover:bg-white/10">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[28px] italic text-royal-300/80">{h.step}</span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-royal-200 transition-colors group-hover:bg-royal-500 group-hover:text-white">
                      <Icon name={h.icon} size={18} />
                    </span>
                  </div>
                  <h3 className="mt-5 text-[16px] font-bold text-white">{h.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-300">{h.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3.5xl bg-gradient-to-br from-royal-600 via-royal-700 to-civic-800 p-10 text-center shadow-pop sm:p-16">
            <div className="pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" style={{
              background: "radial-gradient(30rem 16rem at 50% -20%, rgba(255,255,255,0.5), transparent 60%)",
            }} />
            <h2 className="relative mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Your city. Your money.{" "}
              <span className="font-display italic font-medium text-gold-300">Your right to know.</span>
            </h2>
            <p className="relative mx-auto mt-5 max-w-xl text-[16px] leading-relaxed text-royal-100">
              Join thousands of Bengaluru citizens tracking ₹{CITY_STATS.totalCr.toLocaleString("en-IN")} crore of public spending — one ward at a time.
            </p>
            <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-[15px] font-bold text-royal-700 shadow-lift transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                Set my location <Icon name="mapPin" size={16} />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-7 py-3.5 text-[15px] font-semibold text-white backdrop-blur transition-all hover:bg-white/20"
              >
                Explore the map
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <Footer />
    </>
  );
}
