import { Link } from "react-router-dom";
import { wardName, type Dataset } from "../data/store";
import type { Work } from "../data/types";
import { inr, shortDate } from "../lib/format";
import { FlagMark } from "./ui";

/** Column header for a list of WorkRows (desktop only). */
export function LedgerHead() {
  return (
    <div className="hidden grid-cols-[92px_minmax(0,1fr)_190px_120px] gap-6 border-b border-ink pb-2 md:grid" aria-hidden="true">
      <span className="folio">Last bill</span>
      <span className="folio">Work</span>
      <span className="folio">Contractor</span>
      <span className="folio text-right">Paid</span>
    </div>
  );
}

export function WorkRow({ work: w, ds, showWard = true }: { work: Work; ds: Dataset; showWard?: boolean }) {
  return (
    <Link
      to={`/work/${encodeURIComponent(w.id)}`}
      className="group margin-red block border-b border-rule py-4 pl-4 transition-colors hover:bg-leaf md:grid md:grid-cols-[92px_minmax(0,1fr)_190px_120px] md:gap-6 md:pl-3"
    >
      <span className="num hidden pt-1 text-[12.5px] text-ink3 md:block">{shortDate(w.lastDate)}</span>

      <span className="block min-w-0">
        <span className="block text-[18px] leading-snug group-hover:text-sindoor">{w.desc}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          {showWard && <span className="folio !text-ink2">{wardName(ds, w.ward)}</span>}
          <span className="folio">{w.category}</span>
          <span className="folio">{w.bills.length} bill{w.bills.length === 1 ? "" : "s"}</span>
          <span className="folio md:hidden">{shortDate(w.lastDate)}</span>
          <FlagMark flags={w.flags} />
        </span>
      </span>

      <span className="mt-2 block truncate text-[15px] italic text-ink2 md:mt-0 md:pt-0.5" title={w.contractor}>
        {w.contractor ?? "contractor not published"}
      </span>

      <span className="num mt-1 block text-[19px] md:mt-0 md:text-right">{inr(w.paidRs)}</span>
    </Link>
  );
}
