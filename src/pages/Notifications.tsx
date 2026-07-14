import { Link } from "react-router-dom";
import { Icon, type IconName } from "../components/icons";
import { Pill, Toggle } from "../components/ui";
import { PROJECTS } from "../data/mock";
import { fmtDate, inr } from "../lib/format";
import { useApp, type NotificationPrefs } from "../state/AppState";

const ALERT_TYPES: { key: keyof NotificationPrefs; icon: IconName; title: string; sub: string }[] = [
  { key: "newProjects", icon: "sparkles", title: "New projects", sub: "A new project is sanctioned in an area you follow" },
  { key: "budgetApprovals", icon: "wallet", title: "Budget approvals", sub: "Administrative approval granted for a followed project" },
  { key: "tenderPublication", icon: "megaphone", title: "Tender publication", sub: "A tender is published on the e-procurement portal" },
  { key: "paymentRelease", icon: "trendingUp", title: "Payment release", sub: "A payment tranche is released to a contractor" },
  { key: "projectCompletion", icon: "checkCircle", title: "Project completion", sub: "A completion certificate is issued" },
  { key: "projectDelays", icon: "alert", title: "Project delays", sub: "A project slips past its work-order deadline" },
];

// Derive a believable inbox from the newest timeline events
const INBOX = PROJECTS.flatMap((p) =>
  p.timeline
    .filter((e) => e.done)
    .slice(-1)
    .map((e) => ({ project: p, event: e })),
)
  .sort((a, b) => (a.event.date < b.event.date ? 1 : -1))
  .slice(0, 8);

const EVENT_TONE: Record<string, { icon: IconName; cls: string }> = {
  "Budget Allocation": { icon: "wallet", cls: "bg-royal-50 text-royal-600 dark:bg-royal-950/60 dark:text-royal-400" },
  Approval: { icon: "checkCircle", cls: "bg-civic-50 text-civic-600 dark:bg-civic-950/60 dark:text-civic-400" },
  "Tender Published": { icon: "megaphone", cls: "bg-gold-100 text-gold-600 dark:bg-gold-700/20 dark:text-gold-300" },
  "Tender Awarded": { icon: "landmark", cls: "bg-gold-100 text-gold-600 dark:bg-gold-700/20 dark:text-gold-300" },
  "Work Order": { icon: "file", cls: "bg-saffron-50 text-saffron-600 dark:bg-saffron-900/30 dark:text-saffron-400" },
  Payments: { icon: "trendingUp", cls: "bg-civic-50 text-civic-600 dark:bg-civic-950/60 dark:text-civic-400" },
  "Geo-tagged Progress": { icon: "mapPin", cls: "bg-royal-50 text-royal-600 dark:bg-royal-950/60 dark:text-royal-400" },
  "Completion Certificate": { icon: "shield", cls: "bg-civic-600 text-white" },
  Audit: { icon: "eye", cls: "bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-300" },
  "Citizen Feedback": { icon: "user", cls: "bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-300" },
};

export default function Notifications() {
  const { prefs, setPref, followedAreas, location } = useApp();
  const enabledCount = Object.values(prefs).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white sm:text-3xl">Alerts</h1>
          <p className="mt-1.5 text-[14px] text-ink-500 dark:text-ink-400">
            {enabledCount} of {ALERT_TYPES.length} alert types on
            {followedAreas.length > 0 && <> · watching {followedAreas.join(", ")}</>}
            {followedAreas.length === 0 && location && <> · watching {location.name}</>}
          </p>
        </div>
        <Pill tone="green">Instant · in-app & email</Pill>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Subscriptions */}
        <section className="card h-fit min-w-0 p-6" aria-labelledby="subs-h">
          <h2 id="subs-h" className="text-[16px] font-bold text-ink-900 dark:text-white">What should we watch for?</h2>
          <p className="mt-1 text-[13px] text-ink-500 dark:text-ink-400">
            Applied to your saved projects and followed areas.
          </p>
          <ul className="mt-5 space-y-1">
            {ALERT_TYPES.map((a) => (
              <li key={a.key} className="flex items-center gap-3.5 rounded-xl px-2 py-3 transition-colors hover:bg-ink-50 dark:hover:bg-ink-800/50">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  a.key === "projectDelays" ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400" : "bg-royal-50 text-royal-600 dark:bg-royal-950/60 dark:text-royal-400"
                }`}>
                  <Icon name={a.icon} size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold text-ink-900 dark:text-white">{a.title}</span>
                  <span className="block text-[12.5px] leading-snug text-ink-400">{a.sub}</span>
                </span>
                <Toggle checked={prefs[a.key]} onChange={(v) => setPref(a.key, v)} label={a.title} />
              </li>
            ))}
          </ul>
        </section>

        {/* Inbox */}
        <section aria-labelledby="inbox-h" className="min-w-0">
          <h2 id="inbox-h" className="text-[16px] font-bold text-ink-900 dark:text-white">Recent activity</h2>
          <p className="mt-1 text-[13px] text-ink-500 dark:text-ink-400">The latest movements across the money trail.</p>
          <ul className="mt-4 space-y-3 stagger">
            {INBOX.map(({ project, event }) => {
              const tone = EVENT_TONE[event.stage] ?? EVENT_TONE.Approval;
              return (
                <li key={`${project.id}-${event.date}`}>
                  <Link to={`/project/${project.id}`} className="card card-hover flex items-start gap-3.5 p-4">
                    <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone.cls}`}>
                      <Icon name={tone.icon} size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-[14px] font-bold text-ink-900 dark:text-white">{event.title}</span>
                        <span className="text-[11.5px] tabular-nums text-ink-400">{fmtDate(event.date)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-ink-500 dark:text-ink-400">
                        {project.name} · {project.area}
                      </span>
                      <span className="mt-1.5 inline-flex items-center gap-2 text-[12px] font-medium text-ink-400">
                        <span className="rounded-md bg-ink-100 px-1.5 py-0.5 dark:bg-ink-800">{project.deptShort}</span>
                        <span className="rounded-md bg-ink-100 px-1.5 py-0.5 dark:bg-ink-800 tabular-nums">{inr(project.budgetL)}</span>
                        {event.amountL !== undefined && (
                          <span className="rounded-md bg-civic-50 px-1.5 py-0.5 font-bold text-civic-700 dark:bg-civic-950/60 dark:text-civic-300 tabular-nums">
                            +{inr(event.amountL)} released
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
