import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useData } from "../data/store";
import type { Flag } from "../data/types";

// ---------------------------------------------------------------- Seal
// A red ledger seal. The text ring reads "ಜನ ಖರ್ಚು · PUBLIC LEDGER · BENGALURU".
export function Seal({ size = 120, className = "", animate = false }: { size?: number; className?: string; animate?: boolean }) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`${animate ? "animate-stamp" : ""} ${className}`}
      style={animate ? undefined : { transform: "rotate(-8deg)" }}
      aria-hidden="true"
    >
      <defs>
        <path id="seal-ring" d="M60 60 m-43 0 a43 43 0 1 1 86 0 a43 43 0 1 1 -86 0" />
      </defs>
      <g fill="none" stroke="rgb(var(--sindoor))">
        <circle cx="60" cy="60" r="56" strokeWidth="2.2" />
        <circle cx="60" cy="60" r="52" strokeWidth="0.8" />
        <circle cx="60" cy="60" r="33" strokeWidth="0.8" />
      </g>
      <text fill="rgb(var(--sindoor))" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 8.4, letterSpacing: "0.22em" }}>
        <textPath href="#seal-ring">PUBLIC LEDGER · BENGALURU · MMXXVI ·</textPath>
      </text>
      <text x="60" y="58" textAnchor="middle" fill="rgb(var(--sindoor))" style={{ fontFamily: '"Noto Serif Kannada", serif', fontSize: 17, fontWeight: 600 }}>
        ಜನ
      </text>
      <text x="60" y="77" textAnchor="middle" fill="rgb(var(--sindoor))" style={{ fontFamily: '"Noto Serif Kannada", serif', fontSize: 13, fontWeight: 600 }}>
        ಖರ್ಚು
      </text>
    </svg>
  );
}

/** Small mark used in the navigation bar. */
export function SealMark({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="rgb(var(--sindoor))" />
      <circle cx="16" cy="16" r="12" fill="none" stroke="rgb(var(--paper))" strokeWidth="0.8" />
      <text x="16" y="21.2" textAnchor="middle" fill="rgb(var(--paper))" style={{ fontFamily: '"Noto Serif Kannada", serif', fontSize: 13, fontWeight: 600 }}>
        ಜ
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------- text
export function Folio({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`folio ${className}`}>{children}</p>;
}

/** Section opening: § numeral, title, optional aside — set on a double rule. */
export function SectionHead({ mark, title, aside, id }: { mark: string; title: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <div className="rule-double flex flex-col gap-2 pt-4 sm:flex-row sm:items-baseline sm:justify-between">
      <h2 id={id} className="flex items-baseline gap-4 text-[28px] font-medium leading-tight tracking-[-0.01em] sm:text-[34px]">
        <span className="font-mono text-[12px] tracking-[0.14em] text-sindoor">§ {mark}</span>
        <span>{title}</span>
      </h2>
      {aside && <div className="folio">{aside}</div>}
    </div>
  );
}

export function Figure({ label, value, note, accent = false }: { label: string; value: ReactNode; note?: ReactNode; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="folio">{label}</dt>
      <dd className={`num mt-2 text-[26px] leading-none tracking-[-0.02em] sm:text-[32px] ${accent ? "text-sindoor" : "text-ink"}`}>{value}</dd>
      {note && <dd className="mt-2 text-[14px] italic text-ink3">{note}</dd>}
    </div>
  );
}

export function FlagMark({ flags }: { flags: Flag[] }) {
  if (!flags.length) return null;
  return (
    <span className="num inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.08em] text-sindoor" title={`${flags.length} automated check${flags.length > 1 ? "s" : ""} raised`}>
      <span aria-hidden="true">⚑</span>
      {flags.length} check{flags.length > 1 ? "s" : ""}
    </span>
  );
}

// ---------------------------------------------------------------- controls
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-4 text-left"
    >
      <span className="text-[17px]">{label}</span>
      <span className={`relative h-5 w-9 shrink-0 border border-ink transition-colors ${checked ? "bg-ink" : "bg-transparent"}`}>
        <span className={`absolute top-[2px] h-[14px] w-[14px] transition-all ${checked ? "left-[18px] bg-paper" : "left-[2px] bg-ink"}`} />
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- states
export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rule-hair grid grid-cols-[80px_1fr_100px] gap-4 py-4">
          <div className="skeleton h-3.5 w-16" />
          <div className="space-y-2"><div className="skeleton h-4 w-4/5" /><div className="skeleton h-3 w-2/5" /></div>
          <div className="skeleton ml-auto h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rule-hair py-14 text-center">
      <p className="text-[22px] italic">{title}</p>
      {children && <div className="mx-auto mt-3 max-w-measure text-[16px] text-ink2">{children}</div>}
    </div>
  );
}

/**
 * Renders children only once the dataset is loaded; otherwise a loading,
 * not-yet-compiled or error state. Keeps every page honest about data status.
 */
export function WithData({ children }: { children: ReactNode }) {
  const s = useData();
  if (s.status === "loading") {
    return (
      <div className="mx-auto max-w-page px-5 py-12 sm:px-8" role="status" aria-label="Loading the ledger">
        <RowsSkeleton rows={8} />
      </div>
    );
  }
  if (s.status === "error") {
    return (
      <div className="mx-auto max-w-page px-5 py-16 sm:px-8">
        <Empty title="The ledger could not be opened.">
          <p className="num text-[13px]">{s.message}</p>
        </Empty>
      </div>
    );
  }
  if (s.status === "empty") {
    return (
      <div className="mx-auto max-w-page px-5 py-16 sm:px-8">
        <Empty title="The ledger has not been compiled yet.">
          <p>
            No published records are loaded. Put the source files in <span className="num text-[14px]">data/raw/</span> and run{" "}
            <span className="num text-[14px]">npm run data</span>. See the <Link to="/data" className="link">data desk</Link>.
          </p>
        </Empty>
      </div>
    );
  }
  return <>{children}</>;
}
