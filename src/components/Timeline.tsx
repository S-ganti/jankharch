import { useEffect, useRef, useState } from "react";
import type { TimelineEvent } from "../data/mock";
import { fmtDate, inr } from "../lib/format";
import { Icon, type IconName } from "./icons";

const STAGE_ICON: Record<string, IconName> = {
  "Budget Allocation": "wallet",
  Approval: "checkCircle",
  "Tender Published": "megaphone",
  "Tender Awarded": "landmark",
  "Work Order": "file",
  Payments: "trendingUp",
  "Geo-tagged Progress": "mapPin",
  "Completion Certificate": "shield",
  Audit: "eye",
  "Citizen Feedback": "user",
};

export function Timeline({ events }: { events: TimelineEvent[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.06 },
    );
    io.observe(el);
    // Fallback so the trail always draws even if the observer never fires
    const fallback = window.setTimeout(() => setVisible(true), 1500);
    return () => {
      io.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  const lastDone = events.reduce((acc, e, i) => (e.done ? i : acc), -1);

  return (
    <ol ref={ref} className="relative ml-1" aria-label="Public money trail timeline">
      {/* rail */}
      <span
        aria-hidden="true"
        className="timeline-rail absolute left-[17px] top-2 h-[calc(100%-16px)] w-0.5 bg-gradient-to-b from-royal-500 via-civic-500 to-ink-200 dark:to-ink-700"
        style={{
          transform: visible ? "scaleY(1)" : "scaleY(0)",
          transition: "transform 1.6s cubic-bezier(0.22,1,0.36,1)",
        }}
      />
      {events.map((ev, i) => {
        const isNext = i === lastDone + 1;
        return (
          <li
            key={i}
            className="relative flex gap-4 pb-7 pl-0 last:pb-0"
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "none" : "translateY(14px)",
              transition: `opacity 0.55s ease ${i * 90 + 150}ms, transform 0.55s cubic-bezier(0.22,1,0.36,1) ${i * 90 + 150}ms`,
            }}
          >
            <span
              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${
                ev.done
                  ? "border-civic-500 bg-civic-500 text-white"
                  : isNext
                    ? "border-royal-500 bg-white text-royal-600 dark:bg-ink-900 dark:text-royal-400"
                    : "border-ink-200 bg-white text-ink-300 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-600"
              }`}
            >
              {ev.done ? <Icon name="check" size={15} strokeWidth={3} /> : <Icon name={STAGE_ICON[ev.stage] ?? "clock"} size={14} />}
              {isNext && (
                <span className="absolute inset-0 animate-ping rounded-full border-2 border-royal-400 opacity-40" />
              )}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className={`text-[14.5px] font-semibold ${ev.done ? "text-ink-900 dark:text-white" : "text-ink-400 dark:text-ink-500"}`}>
                  {ev.title}
                </p>
                <span className="text-[12px] tabular-nums text-ink-400 dark:text-ink-500">
                  {ev.done || isNext ? fmtDate(ev.date) : "Upcoming"}
                </span>
              </div>
              <p className={`mt-0.5 text-[13px] leading-relaxed ${ev.done ? "text-ink-500 dark:text-ink-400" : "text-ink-400/70 dark:text-ink-600"}`}>
                {ev.detail}
              </p>
              {ev.amountL !== undefined && ev.done && (
                <span className="mt-1.5 inline-block rounded-md bg-civic-50 px-2 py-0.5 text-[12.5px] font-bold text-civic-700 dark:bg-civic-950/60 dark:text-civic-300 tabular-nums">
                  {inr(ev.amountL)}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
