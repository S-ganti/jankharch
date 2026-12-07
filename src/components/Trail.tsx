import type { ReactNode } from "react";
import { sourceOf, useEvidence, type Dataset } from "../data/store";
import { DOC_LABEL, docHref, type Doc, type JobEvidence, type Work } from "../data/types";
import { fmtDate, inr, roman } from "../lib/format";

// Hand-checked notes on specific documents. Only add what a person has read.
const CHECKED_NOTES: Record<string, { progress?: string; completion?: string }> = {
  "003-22-000016": {
    progress: "Checked by hand: the photos show printed GPS coordinates; embedded location data and capture times were not verified. One after-work photo shows a room interior despite the compound-wall caption.",
    completion: "Checked by hand: the report records 13 June 2022 as the completion or measurement date. It is attached to one bill and does not establish completion of every site in the package.",
  },
};

type Stage = {
  title: string;
  /** what fills this stage once linked */
  awaiting: string;
  body?: ReactNode;
  /** "ledger" = published payment rows; "docs" = documents on BBMP's portal */
  kind?: "ledger" | "docs";
};

type Tagged = { doc: Doc; bill?: string };

function DocLinks({ items, showBill }: { items: Tagged[]; showBill: boolean }) {
  const count = new Map<string, number>();
  const total = new Map<string, number>();
  for (const { doc } of items) total.set(doc[0], (total.get(doc[0]) ?? 0) + 1);
  return (
    <ul className="space-y-1 text-[15.5px]">
      {items.map(({ doc, bill }) => {
        const n = (count.get(doc[0]) ?? 0) + 1;
        count.set(doc[0], n);
        const label = DOC_LABEL[doc[0]] ?? doc[0];
        return (
          <li key={doc[1]}>
            <a className="underline decoration-rule underline-offset-2 hover:decoration-ink" href={docHref(doc)} target="_blank" rel="noreferrer">
              {label}{(total.get(doc[0]) ?? 0) > 1 ? ` ${n}` : ""}
            </a>
            {showBill && bill && <span className="num ml-2 text-[12px] text-ink3">bill {bill}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function pick(ev: JobEvidence | null, codes: string[], scope: "orders" | "bills" | "both" = "both"): Tagged[] {
  if (!ev) return [];
  const out: Tagged[] = [];
  const seen = new Set<string>();
  const add = (doc: Doc, bill?: string) => {
    if (!codes.includes(doc[0]) || seen.has(doc[1])) return;
    seen.add(doc[1]);
    out.push({ doc, bill });
  };
  if (scope !== "bills") for (const o of Object.values(ev.orders)) o.docs.forEach((d) => add(d));
  if (scope !== "orders") for (const [id, b] of Object.entries(ev.bills)) b.docs.forEach((d) => add(d, id));
  out.sort((a, b) => codes.indexOf(a.doc[0]) - codes.indexOf(b.doc[0]));
  return out;
}

const PORTAL_NOTE = "Links open documents on BBMP's IFMS portal, as attached to this job's bills. We list what is attached; we have not read every document.";

/**
 * The ten entries of a public rupee. Stages the payment files record, and
 * stages with documents attached on BBMP's own portal, are written in ink;
 * the rest are set in faded italic with the source that would fill them.
 * Nothing is inferred.
 */
export function Trail({ work: w, ds }: { work: Work; ds: Dataset }) {
  const evState = useEvidence(w.job ?? w.id);
  const ev = evState.status === "ready" ? evState.ev : null;
  const many = ev ? Object.keys(ev.bills).length > 1 : false;
  const notes = (w.job && CHECKED_NOTES[w.job]) || {};

  const docs = (codes: string[], extra?: ReactNode, scope?: "orders" | "bills" | "both"): ReactNode => {
    const items = pick(ev, codes, scope);
    if (!items.length) return undefined;
    return (
      <div className="space-y-2">
        <DocLinks items={items} showBill={many} />
        {extra}
      </div>
    );
  };

  const budget: ReactNode = ev && (ev.heads.length || ev.funds.length) ? (
    <div className="space-y-1 text-[15.5px]">
      {ev.heads.map((h) => <p key={h}>Budget head <span className="num text-[14px]">{h}</span></p>)}
      {ev.funds.length > 0 && <p>Fund {ev.funds.join(", ")}</p>}
      <p className="text-[14px] text-ink3">The account head the bills were charged to. It shows where the money was booked, not how much was allocated.</p>
    </div>
  ) : undefined;

  const orders = ev ? Object.entries(ev.orders) : [];
  const order: ReactNode =
    w.wo || w.sanctionedRs != null || w.job || orders.length ? (
      <div className="space-y-2 text-[16px]">
        {w.job && <p>Job number <span className="num text-[14px]">{w.job}</span></p>}
        {w.wo && <p>Work order <span className="num text-[14px]">{w.wo}</span></p>}
        {orders.filter(([no]) => no !== w.wo).map(([no, o]) => (
          <p key={no}>Work order <span className="num text-[14px]">{no}</span>{o.date && <span className="text-ink3"> · {fmtDate(o.date.slice(0, 10))}</span>}</p>
        ))}
        {w.sanctionedRs != null && <p>Work-order amount <span className="num text-[15px]">{inr(w.sanctionedRs)}</span></p>}
        {docs(["WO", "PMCWO", "SCHB", "PERT"], undefined, "both")}
      </div>
    ) : undefined;

  const bills: ReactNode = w.bills.length ? (
    <ol className="mt-1 divide-y divide-rule border-y border-rule">
      {w.bills.map((b, i) => {
        const src = sourceOf(ds, b.src[0]);
        const billDocs = b.id && ev?.bills[b.id] ? ev.bills[b.id].docs.filter((d) => d[0] === "MB" || d[0] === "BILL") : [];
        return (
          <li key={i} className="grid grid-cols-[1fr_auto] gap-x-4 py-2.5">
            <span>
              <span className="text-[16px]">{b.date ? fmtDate(b.date) : "Undated bill"}</span>
              {b.no && <span className="num ml-3 text-[12.5px] text-ink3">{b.no}</span>}
              <span className="folio mt-0.5 block normal-case tracking-normal">
                {src?.file ?? "source"} · line {b.src[1]}
              </span>
              {b.legs && b.legs.length > 1 && (
                <span className="mt-1 block text-[14px] text-ink2">
                  Paid in {b.legs.length} transfers: {b.legs.map((l) => `${l.date ? fmtDate(l.date) : "undated"} (${inr(l.netRs)}, line ${l.src[1]})`).join("; ")}. The source repeats the bill on every transfer row, so it is counted once, using the last row; that amount matches the city's accounts system.
                </span>
              )}
              {billDocs.length > 0 && (
                <span className="mt-1 block">
                  <DocLinks items={billDocs.map((doc) => ({ doc }))} showBill={false} />
                </span>
              )}
            </span>
            <span className="num text-right text-[16px]">
              {inr(b.netRs ?? b.grossRs)}
              {b.netRs != null && b.grossRs != null && b.grossRs !== b.netRs && (
                <span className="block text-[11.5px] text-ink3">gross {inr(b.grossRs)}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  ) : undefined;

  const note = (t?: string) => (t ? <p className="text-[14.5px] text-ink2">{t}</p> : undefined);

  const stages: Stage[] = [
    { title: "Budget head", awaiting: "Corporation budget line items are published as PDF/XLSX; not yet linked", body: budget, kind: "ledger" },
    { title: "Administrative approval", awaiting: "No approval order attached to this job's bills", body: docs(["AS", "TS", "EST", "DPR"]), kind: "docs" },
    { title: "Tender published", awaiting: "No tender document attached; the KPPP notice is not yet linked", body: docs(["TEN"]), kind: "docs" },
    { title: "Contract signed", awaiting: "No agreement attached to this job's bills", body: docs(["AGR"]), kind: "docs" },
    { title: "Work order", awaiting: "Not in this source file", body: order, kind: "ledger" },
    { title: "Payments", awaiting: "No bills recorded", body: bills, kind: "ledger" },
    {
      title: "Photos of the work", awaiting: "No before, during or after photos attached", kind: "docs",
      body: docs(["P1", "P2", "P3"], <>{note(notes.progress)}<p className="text-[14px] text-ink3">Photos are uploaded by the department with the bill. Any location printed on them has not been checked by us.</p></>),
    },
    { title: "Completion", awaiting: "No completion certificate attached", body: docs(["CC", "JC", "RH"], note(notes.completion)), kind: "docs" },
    {
      title: "Quality checks", awaiting: "No quality or inspection report attached; State Audit reports are not itemised", kind: "docs",
      body: docs(["QC", "IR", "PMC"], <p className="text-[14px] text-ink3">These are the department's own and its consultants' reports, not an independent audit.</p>),
    },
    { title: "Citizen feedback", awaiting: "Not yet built" },
  ];

  return (
    <div>
      <ol className="relative" aria-label="Money trail, ten stages">
        {stages.map((s, i) => {
          const recorded = s.body != null;
          return (
            <li key={s.title} className="grid grid-cols-[52px_1fr] gap-x-4 border-t border-rule py-5 first:border-t-ink">
              <span className={`num pt-1 text-[13px] ${recorded ? "text-sindoor" : "text-ink3"}`}>{roman(i + 1)}</span>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className={`text-[20px] leading-tight ${recorded ? "" : "text-ink3"}`}>{s.title}</h3>
                  <span className={`folio ${recorded ? "!text-sindoor" : ""}`}>
                    {recorded ? (s.kind === "docs" ? "Document on city portal" : "Recorded") : evState.status === "loading" && s.kind === "docs" ? "Checking…" : "Not in source"}
                  </span>
                </div>
                {recorded ? <div className="mt-2">{s.body}</div> : <p className="mt-1 text-[15px] italic text-ink3">{s.awaiting}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {ev && <p className="mt-2 border-t border-rule pt-3 text-[14px] text-ink3">{PORTAL_NOTE} Source: IFMS archive compiled by Vonter/blr-municipal-accounts (ODbL).</p>}
    </div>
  );
}
