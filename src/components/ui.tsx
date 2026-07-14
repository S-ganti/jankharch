import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Status } from "../data/mock";
import { Icon, type IconName } from "./icons";

// ---------------------------------------------------------------- Buttons
export function Button({
  children,
  variant = "primary",
  icon,
  className = "",
  ...rest
}: {
  children?: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "green";
  icon?: IconName;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const styles = {
    primary:
      "bg-royal-600 text-white hover:bg-royal-700 active:bg-royal-800 shadow-soft hover:shadow-glow-royal",
    green:
      "bg-civic-600 text-white hover:bg-civic-700 active:bg-civic-800 shadow-soft",
    secondary:
      "bg-white dark:bg-ink-900 text-ink-800 dark:text-ink-100 border border-ink-200 dark:border-ink-700 hover:border-ink-300 dark:hover:border-ink-600 hover:shadow-soft",
    ghost:
      "text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-800",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${styles} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}

export function IconButton({
  name,
  label,
  active = false,
  className = "",
  ...rest
}: {
  name: IconName;
  label: string;
  active?: boolean;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 active:scale-95 ${
        active
          ? "bg-royal-600 text-white shadow-glow-royal"
          : "text-ink-500 dark:text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-ink-800 dark:hover:text-ink-100"
      } ${className}`}
      {...rest}
    >
      <Icon name={name} size={17} />
    </button>
  );
}

// ---------------------------------------------------------------- Badges
const STATUS_STYLE: Record<Status, string> = {
  Approved:
    "bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-300 border-ink-200 dark:border-ink-700",
  "Tender Published":
    "bg-royal-50 text-royal-700 dark:bg-royal-950/60 dark:text-royal-300 border-royal-200 dark:border-royal-900",
  "Tender Awarded":
    "bg-gold-100 text-gold-700 dark:bg-gold-700/20 dark:text-gold-300 border-gold-200 dark:border-gold-700/40",
  "Work Order Issued":
    "bg-saffron-50 text-saffron-700 dark:bg-saffron-900/30 dark:text-saffron-300 border-saffron-200 dark:border-saffron-800/50",
  "In Progress":
    "bg-civic-50 text-civic-700 dark:bg-civic-950/60 dark:text-civic-300 border-civic-200 dark:border-civic-900",
  Completed:
    "bg-civic-600 text-white border-civic-600 dark:bg-civic-500 dark:border-civic-500",
};

export function StatusBadge({ status, delayed }: { status: Status; delayed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_STYLE[status]}`}
      >
        {status === "In Progress" && (
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-civic-500 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-civic-500" />
          </span>
        )}
        {status}
      </span>
      {delayed && (
        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[12px] font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          <Icon name="alert" size={11} /> Delayed
        </span>
      )}
    </span>
  );
}

export function Pill({
  children,
  tone = "grey",
}: {
  children: ReactNode;
  tone?: "grey" | "blue" | "green" | "gold" | "red";
}) {
  const tones = {
    grey: "bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-300",
    blue: "bg-royal-50 text-royal-700 dark:bg-royal-950/70 dark:text-royal-300",
    green: "bg-civic-50 text-civic-700 dark:bg-civic-950/70 dark:text-civic-300",
    gold: "bg-gold-100 text-gold-700 dark:bg-gold-700/20 dark:text-gold-300",
    red: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${tones}`}>
      {children}
    </span>
  );
}

// ---------------------------------------------------------------- Layout
export function SectionHeading({
  eyebrow,
  title,
  sub,
  center = false,
}: {
  eyebrow?: string;
  title: ReactNode;
  sub?: string;
  center?: boolean;
}) {
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className="label-caps mb-3">{eyebrow}</p>}
      <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink-900 dark:text-white">
        {title}
      </h2>
      {sub && <p className="mt-3 text-[16px] leading-relaxed text-ink-500 dark:text-ink-400">{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- Progress
export function ProgressBar({ pct, tone = "blue" }: { pct: number; tone?: "blue" | "green" | "red" }) {
  const bar = { blue: "bg-royal-600", green: "bg-civic-500", red: "bg-red-500" }[tone];
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full ${bar} transition-[width] duration-1000 ease-out`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ---------------------------------------------------------------- Toggle
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${
        checked ? "bg-civic-600" : "bg-ink-200 dark:bg-ink-700"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

// ---------------------------------------------------------------- Skeletons
export function CardSkeleton() {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3">
        <div className="skeleton h-10 w-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 w-2/3" />
          <div className="skeleton h-3 w-1/3" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-5/6" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="skeleton h-7 w-20 rounded-full" />
        <div className="skeleton h-7 w-24 rounded-full" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Counter
export function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  duration = 1400,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Interval-driven (not rAF) so the count-up survives throttled renderers;
    // IO starts it on scroll-into-view, a timeout fallback guarantees it runs.
    let started = false;
    let iv: number | undefined;
    const start = () => {
      if (started) return;
      started = true;
      const t0 = performance.now();
      iv = window.setInterval(() => {
        const p = Math.min((performance.now() - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(value * eased));
        if (p >= 1 && iv !== undefined) window.clearInterval(iv);
      }, 24);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    const fallback = window.setTimeout(start, 1600);
    return () => {
      io.disconnect();
      window.clearTimeout(fallback);
      if (iv !== undefined) window.clearInterval(iv);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

// ---------------------------------------------------------------- Reveal on scroll
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    // Never leave content hidden if the observer is starved (throttled tabs,
    // reduced-capability renderers): reveal unconditionally after a beat.
    const fallback = window.setTimeout(() => setShown(true), 1800);
    return () => {
      io.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "none" : "translateY(22px)",
        transition: `opacity 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- Empty state
export function EmptyState({
  icon,
  title,
  sub,
  action,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-400 dark:bg-ink-800 dark:text-ink-500">
        <Icon name={icon} size={24} />
      </div>
      <h3 className="mt-4 text-[17px] font-semibold text-ink-800 dark:text-ink-100">{title}</h3>
      {sub && <p className="mt-1.5 max-w-sm text-[14px] text-ink-500 dark:text-ink-400">{sub}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
