import type { ReactNode } from "react";
import { sourceOf, type Dataset } from "../data/store";
import type { Work } from "../data/types";
import { fmtDate, inr, roman } from "../lib/format";

// IFMS attachments are keyed by the official bill reference, not by an OpenCity
// payment row. One bill may have multiple RTGS installments.
const IFMS_EVIDENCE = {
  "23-002919": {
    job: "003-22-000016",
    workOrder: "WO-000129",
    photos: [
      ["Before-work photos (PDF)", "https://accounts.bbmp.gov.in/vssIFMS/Files1/WB-photo1--01745384-before(6).pdf"],
      ["Work-in-progress photos (PDF)", "https://accounts.bbmp.gov.in/vssIFMS/Files1/WB-photo2--87690149-during(5).pdf"],
      ["After-work photos (PDF)", "https://accounts.bbmp.gov.in/vssIFMS/Files1/WB-photo3--89513777-after(8).pdf"],
    ],
    completion: "https://accounts.bbmp.gov.in/vssIFMS/Files1/WB-CC--85990832-compl(5).pdf",
  },
} as const;

type Stage = {
  title: string;
  /** what fills this stage once linked */
  awaiting: string;
  body?: ReactNode;
};

/**
 * The ten entries of a public rupee. Stages the source files actually record
 * are written in ink; stages not yet published or linked are set in faded
 * italic with the source that would fill them. Nothing is inferred.
 */
export function Trail({ work: w, ds }: { work: Work; ds: Dataset }) {
  const order: ReactNode =
    w.wo || w.sanctionedRs != null || w.job ? (
      <div className="space-y-1 text-[16px]">
        {w.job && <p>Job number <span className="num text-[14px]">{w.job}</span></p>}
        {w.wo && <p>Work order <span className="num text-[14px]">{w.wo}</span></p>}
        {w.sanctionedRs != null && <p>Work-order amount <span className="num text-[15px]">{inr(w.sanctionedRs)}</span></p>}
      </div>
    ) : undefined;

  const bills: ReactNode = w.bills.length ? (
    <ol className="mt-1 divide-y divide-rule border-y border-rule">
      {w.bills.map((b, i) => {
        const src = sourceOf(ds, b.src[0]);
        return (
          <li key={i} className="grid grid-cols-[1fr_auto] gap-x-4 py-2.5">
            <span>
              <span className="text-[16px]">{b.date ? fmtDate(b.date) : "Undated bill"}</span>
              {b.no && <span className="num ml-3 text-[12.5px] text-ink3">{b.no}</span>}
              <span className="folio mt-0.5 block normal-case tracking-normal">
                {src?.file ?? "source"} · line {b.src[1]}
              </span>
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

  const evidence = Object.entries(IFMS_EVIDENCE).find(([, entry]) => entry.job === w.job);
  const billEvidence = evidence ? (() => {
    const [reference, entry] = evidence;
    const caption = <p className="text-ink3">BBMP IFMS bill <span className="num">{reference}</span> · Work order <span className="num">{entry.workOrder}</span></p>;
    return {
      progress: (
        <div className="space-y-2 text-[15px]">
          {caption}
          <ul className="list-disc space-y-1 pl-5">
            {entry.photos.map(([label, url]) => <li key={url}><a className="underline" href={url}>{label}</a></li>)}
          </ul>
          <p>The photos show printed GPS coordinates. Embedded location metadata and capture times weren’t verified. An after-work photo shows a room interior despite the compound-wall caption. These are bill attachments, not proof of progress across the package.</p>
        </div>
      ),
      completion: (
        <div className="space-y-2 text-[15px]">
          {caption}
          <p><a className="underline" href={entry.completion}>Signed BBMP completion report (PDF)</a></p>
          <p>The report records 13 June 2022 as the completion or measurement date. It’s attached to this bill and doesn’t establish completion of every site or item in the package.</p>
        </div>
      ),
    };
  })() : undefined;

  const stages: Stage[] = [
    { title: "Budget allocation", awaiting: "Corporation budget 2026-27 line items (published as PDF/XLSX; not yet linked)" },
    { title: "Administrative approval", awaiting: "Approval orders are not published in machine-readable form" },
    { title: "Tender published", awaiting: "Karnataka Public Procurement Portal (KPPP) notice — linking pending" },
    { title: "Tender awarded", awaiting: "KPPP award details — no bulk export published" },
    { title: "Work order", awaiting: "Not in this source file", body: order },
    { title: "Payments", awaiting: "No bills recorded", body: bills },
    { title: "Geo-tagged progress", awaiting: "No progress photos linked to this work", body: billEvidence?.progress },
    { title: "Completion certificate", awaiting: "No completion report linked to this work", body: billEvidence?.completion },
    { title: "Audit", awaiting: "State Audit and Accounts Department reports lag by years and are not itemised" },
    { title: "Citizen feedback", awaiting: "Not yet built" },
  ];

  return (
    <ol className="relative" aria-label="Money trail, ten stages">
      {stages.map((s, i) => {
        const recorded = s.body != null;
        return (
          <li key={s.title} className="grid grid-cols-[52px_1fr] gap-x-4 border-t border-rule py-5 first:border-t-ink">
            <span className={`num pt-1 text-[13px] ${recorded ? "text-sindoor" : "text-ink3"}`}>{roman(i + 1)}</span>
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className={`text-[20px] leading-tight ${recorded ? "" : "text-ink3"}`}>{s.title}</h3>
                <span className={`folio ${recorded ? "!text-sindoor" : ""}`}>{recorded ? "Recorded" : "Not in source"}</span>
              </div>
              {recorded ? <div className="mt-2">{s.body}</div> : <p className="mt-1 text-[15px] italic text-ink3">{s.awaiting}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
