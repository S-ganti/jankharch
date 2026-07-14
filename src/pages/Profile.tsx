import { Link } from "react-router-dom";
import { ProjectCard } from "../components/ProjectCard";
import { Icon } from "../components/icons";
import { Button, EmptyState, Pill, Toggle } from "../components/ui";
import { AREAS, PROJECTS } from "../data/mock";
import { inr } from "../lib/format";
import { useApp, type NotificationPrefs } from "../state/AppState";

const PREF_LABELS: Record<keyof NotificationPrefs, string> = {
  newProjects: "New projects",
  budgetApprovals: "Budget approvals",
  tenderPublication: "Tender publication",
  paymentRelease: "Payment release",
  projectCompletion: "Project completion",
  projectDelays: "Project delays",
};

export default function Profile() {
  const { saved, followedAreas, toggleFollowArea, prefs, setPref, location, dark, toggleDark, highContrast, toggleContrast } = useApp();
  const savedProjects = PROJECTS.filter((p) => saved.includes(p.id));
  const savedCr = Math.round(savedProjects.reduce((s, p) => s + p.budgetL, 0) / 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Identity card */}
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-0 hero-mesh" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-royal-500 to-civic-600 text-2xl font-extrabold text-white shadow-lift">
            C
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-ink-900 dark:text-white">Bengaluru Citizen</h1>
            <p className="mt-0.5 text-[14px] text-ink-500 dark:text-ink-400">
              Citizen watchdog · {location ? `${location.name}, Bengaluru` : "Location not set"}
            </p>
          </div>
          <div className="flex gap-6 text-center">
            {[
              { v: String(savedProjects.length), t: "Saved" },
              { v: String(followedAreas.length), t: "Areas" },
              { v: savedCr ? inr(savedCr * 100) : "₹0", t: "Watching" },
            ].map((s) => (
              <div key={s.t}>
                <p className="text-[22px] font-extrabold text-ink-900 dark:text-white tabular-nums">{s.v}</p>
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">{s.t}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          {/* Saved projects */}
          <section aria-labelledby="saved-h">
            <div className="flex items-center justify-between">
              <h2 id="saved-h" className="text-[18px] font-extrabold tracking-tight text-ink-900 dark:text-white">
                Saved projects
              </h2>
              <Pill tone="gold">{savedProjects.length} saved</Pill>
            </div>
            {savedProjects.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon="bookmark"
                  title="Nothing saved yet"
                  sub="Tap the Save button on any project card to keep an eye on it here."
                  action={
                    <Link to="/feed">
                      <Button icon="compass">Browse the feed</Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                {savedProjects.map((p, i) => (
                  <ProjectCard key={p.id} project={p} index={i} />
                ))}
              </div>
            )}
          </section>

          {/* Followed areas */}
          <section aria-labelledby="areas-h">
            <h2 id="areas-h" className="text-[18px] font-extrabold tracking-tight text-ink-900 dark:text-white">
              Followed areas
            </h2>
            <p className="mt-1 text-[13.5px] text-ink-500 dark:text-ink-400">
              You'll get alerts for new spending in these neighbourhoods.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {AREAS.map((a) => {
                const active = followedAreas.includes(a.name);
                return (
                  <button
                    key={a.name}
                    onClick={() => toggleFollowArea(a.name)}
                    aria-pressed={active}
                    className={`chip ${active ? "chip-active" : "chip-idle"}`}
                  >
                    {active && <Icon name="check" size={12} strokeWidth={3} />}
                    {a.name}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right rail: settings */}
        <div className="space-y-5">
          <section className="card p-5" aria-labelledby="ns-h">
            <h2 id="ns-h" className="flex items-center gap-2 text-[15px] font-bold text-ink-900 dark:text-white">
              <Icon name="bell" size={16} className="text-royal-500" /> Notification settings
            </h2>
            <ul className="mt-4 space-y-3.5">
              {(Object.keys(PREF_LABELS) as (keyof NotificationPrefs)[]).map((k) => (
                <li key={k} className="flex items-center justify-between gap-3">
                  <span className="text-[13.5px] font-medium text-ink-600 dark:text-ink-300">{PREF_LABELS[k]}</span>
                  <Toggle checked={prefs[k]} onChange={(v) => setPref(k, v)} label={PREF_LABELS[k]} />
                </li>
              ))}
            </ul>
            <Link to="/notifications" className="mt-4 block text-[13px] font-semibold text-royal-600 hover:underline dark:text-royal-400">
              Manage alerts in detail →
            </Link>
          </section>

          <section className="card p-5" aria-labelledby="ap-h">
            <h2 id="ap-h" className="flex items-center gap-2 text-[15px] font-bold text-ink-900 dark:text-white">
              <Icon name="settings" size={16} className="text-royal-500" /> Appearance & access
            </h2>
            <ul className="mt-4 space-y-3.5">
              <li className="flex items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-ink-600 dark:text-ink-300">Dark mode</span>
                <Toggle checked={dark} onChange={toggleDark} label="Dark mode" />
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-ink-600 dark:text-ink-300">High contrast</span>
                <Toggle checked={highContrast} onChange={toggleContrast} label="High contrast" />
              </li>
            </ul>
            <p className="mt-4 rounded-xl bg-ink-50 p-3 text-[12px] leading-relaxed text-ink-500 dark:bg-ink-800/60 dark:text-ink-400">
              <kbd className="rounded border border-ink-300 px-1 font-semibold dark:border-ink-600">Tab</kbd> to navigate ·{" "}
              <kbd className="rounded border border-ink-300 px-1 font-semibold dark:border-ink-600">⌘K</kbd> to search — the
              whole platform is keyboard-first.
            </p>
          </section>

          <section className="card p-5" aria-labelledby="loc-h">
            <h2 id="loc-h" className="flex items-center gap-2 text-[15px] font-bold text-ink-900 dark:text-white">
              <Icon name="mapPin" size={16} className="text-royal-500" /> Home location
            </h2>
            {location ? (
              <div className="mt-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14.5px] font-bold text-ink-900 dark:text-white">{location.name}</p>
                  <p className="text-[12px] text-ink-400">Ward {location.ward} · {location.zone} zone</p>
                </div>
                <Link to="/onboarding">
                  <Button variant="secondary">Change</Button>
                </Link>
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-[13.5px] text-ink-500 dark:text-ink-400">Set a home location to personalise your feed.</p>
                <Link to="/onboarding" className="mt-3 inline-block">
                  <Button icon="gps">Set location</Button>
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
