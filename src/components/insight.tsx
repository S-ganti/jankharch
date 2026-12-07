import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { WorkBrief } from "../data/types";
import { inr } from "../lib/format";
import { Empty, RowsSkeleton } from "./ui";

// Shared pieces for the citizen-facing pages: plain bars, plain sentences.

/** "20 months", "11 days", "2.4 years" */
export function duration(days: number | undefined): string {
  if (days == null) return "—";
  if (days < 45) return `${days} day${days === 1 ? "" : "s"}`;
  if (days < 730) return `${Math.round(days / 30.4)} months`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, "")} years`;
}

/** 37.6 → "₹38 of every ₹100" */
export const per100 = (share: number) => `₹${Math.round(share)} of every ₹100`;

export const fyLabel = (fy: string) => `FY ${fy}`;

/** A labelled horizontal bar. Width is relative to `max`; the figure is printed, never only drawn. */
export function Bar({ label, value, max, figure, note, accent = false, to }: {
  label: ReactNode; value: number; max: number; figure: ReactNode; note?: ReactNode; accent?: boolean; to?: string;
}) {
  const w = max > 0 ? Math.max(0.6, (value / max) * 100) : 0;
  const body = (
    <>
      <span className="text-[16px] leading-snug">{label}{note && <span className="block text-[13px] text-ink3">{note}</span>}</span>
      <span className="relative h-[10px] self-center bg-rule/60" aria-hidden="true">
        <span className={`absolute inset-y-0 left-0 ${accent ? "bg-sindoor" : "bg-ink"}`} style={{ width: `${w}%` }} />
      </span>
      <span className="num text-right text-[14px]">{figure}</span>
    </>
  );
  const cls = "grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-start gap-x-4 gap-y-1 border-b border-rule py-2.5 sm:grid-cols-[minmax(0,14rem)_1fr_7.5rem]";
  return to ? <Link to={to} className={`${cls} hover:text-sindoor`}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** One finding: a sentence a citizen can repeat, the evidence, and how it was counted. */
export function Finding({ mark, id, claim, children, how, more }: {
  mark: string; id: string; claim: ReactNode; children: ReactNode; how: ReactNode; more?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="rule-double grid gap-8 pt-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <div>
        <p className="num text-[13px] text-sindoor">{mark}</p>
        <h3 id={id} className="mt-3 text-[28px] leading-[1.12] tracking-[-0.01em] sm:text-[34px]">{claim}</h3>
        <p className="mt-4 text-[15px] leading-relaxed text-ink3"><span className="folio mr-2">How we counted</span>{how}</p>
        {more && <div className="mt-4">{more}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function BriefRow({ w, ward }: { w: WorkBrief; ward?: string }) {
  return (
    <Link to={`/work/${encodeURIComponent(w.id)}`} className="group grid grid-cols-[1fr_auto] gap-4 border-b border-rule py-3 hover:text-sindoor">
      <span>
        <span className="block text-[16px] leading-snug">{w.desc}</span>
        <span className="folio mt-1 block !text-ink3">{[ward, w.category, `FY ${w.fy}`, w.contractor].filter(Boolean).join(" · ")}</span>
      </span>
      <span className="num text-[15px]">{inr(w.paidRs)}</span>
    </Link>
  );
}

type L = { status: "loading" } | { status: "empty" } | { status: "error"; message: string } | { status: "ready" };
/** Loading / empty / error states for the light files (summary, ward cards). */
export function Gate({ s, children, rows = 6 }: { s: L; children: ReactNode; rows?: number }) {
  if (s.status === "loading") return <div role="status" aria-label="Loading"><RowsSkeleton rows={rows} /></div>;
  if (s.status === "error") return <Empty title="This part of the ledger could not be opened."><p className="num text-[13px]">{s.message}</p></Empty>;
  if (s.status === "empty") return <Empty title="The ledger has not been compiled yet."><p>See the <Link to="/data" className="link">data desk</Link>.</p></Empty>;
  return <>{children}</>;
}
