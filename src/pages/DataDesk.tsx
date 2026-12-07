import { Folio, SectionHead, WithData } from "../components/ui";
import { useAreas, useDataset, type Dataset } from "../data/store";
import { mapEra } from "../data/types";
import { fmtDate, inr, roman } from "../lib/format";

const COVERAGE: [string, string, "live" | "docs" | "pending" | "closed"][] = [
  ["Budget head", "IFMS budget head and fund of each bill (shown on each work). Corporation budget line items (PDF/XLSX) not yet linked", "pending"],
  ["Administrative approval", "IFMS bill attachments (approval, technical sanction, estimate, project report), linked per work", "docs"],
  ["Tender published", "IFMS bill attachments (tender document). KPPP notices not yet linked by job number", "docs"],
  ["Contract signed", "IFMS bill attachments (agreement)", "docs"],
  ["Work order", "BBMP/GBA IFMS work-order releases via OpenCity", "live"],
  ["Payments", "BBMP/GBA IFMS bill instalments via OpenCity", "live"],
  ["Photos of the work", "IFMS bill attachments (before, during, after photos). Not checked by us", "docs"],
  ["Completion", "IFMS bill attachments (completion and joint certificates)", "docs"],
  ["Quality checks", "IFMS bill attachments (quality-control and inspection reports). The statutory audit (Karnataka State Audit and Accounts Department) is years behind and not itemised", "docs"],
  ["Citizen feedback", "Requires a server; not built", "pending"],
];
const STATUS_LABEL = { live: "In the ledger", docs: "Linked documents", pending: "Next", closed: "Not published" };
const KIND_LABEL = { works: "Work orders & bills", boundaries: "Ward boundaries", evidence: "Bill documents (IFMS)" };

export default function DataDesk() {
  const ds = useDataset();
  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <Folio>Data desk · sources and method</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">How the ledger is compiled</h1>
      <p className="mt-6 max-w-measure text-[19px] text-ink2">
        Nothing here is typed in by hand. A script reads published files, checks them, and writes the ledger. Every figure keeps a pointer to the file and line it came from.
      </p>
      <WithData>{ds && <Body ds={ds} />}</WithData>
      <Method />
    </div>
  );
}

function Body({ ds }: { ds: Dataset }) {
  const m = ds.meta;
  return (
    <>
      <section className="mt-14" aria-labelledby="sources">
        <SectionHead mark="I" id="sources" title="Source files" aside={`compiled ${fmtDate(m.builtAt.slice(0, 10))}`} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-ink">
                {["File", "Kind", "Rows", "SHA-256", "Retrieved"].map((h) => <th key={h} className="folio py-2 pr-4 font-normal">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {m.sources.map((s) => (
                <tr key={s.file} className="border-b border-rule align-top">
                  <td className="py-3 pr-4">
                    <p className="text-[16px]">{s.title}</p>
                    <p className="num break-all text-[12px] text-ink3">{s.file}</p>
                    <a href={s.url} target="_blank" rel="noreferrer" className="link text-[14px]">{s.publisher} ↗</a>
                  </td>
                  <td className="py-3 pr-4 text-[15px]">{KIND_LABEL[s.kind]}<span className="folio block">{/^\d+$/.test(s.regime) ? mapEra(s.regime) : s.regime}{s.regimeNote ? " (inferred)" : ""}</span>{s.regimeNote && <span className="mt-1 block text-[13px] italic text-ink3">{s.regimeNote}</span>}</td>
                  <td className="num py-3 pr-4 text-[14px]">{s.rows.toLocaleString("en-IN")}</td>
                  <td className="num py-3 pr-4 text-[11px] text-ink3" title={s.sha256}>{s.sha256.slice(0, 20)}…</td>
                  <td className="num py-3 text-[13px]">{s.retrievedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
          <div><dt className="folio">Works</dt><dd className="num mt-1 text-[22px]">{m.totals.works.toLocaleString("en-IN")}</dd></div>
          <div><dt className="folio">Bills</dt><dd className="num mt-1 text-[22px]">{m.totals.bills.toLocaleString("en-IN")}</dd></div>
          <div><dt className="folio">Paid</dt><dd className="num mt-1 text-[22px]">{inr(m.totals.paidRs)}</dd></div>
          <div><dt className="folio">Boundary wards</dt><dd className="num mt-1 text-[22px]">{ds.wards.length}</dd></div>
        </dl>
      </section>

      <section className="mt-16" aria-labelledby="checks">
        <SectionHead mark="II" id="checks" title="What the script set aside" />
        {m.warnings.length === 0 ? (
          <p className="mt-4 italic text-ink3">No rows were set aside.</p>
        ) : (
          <ul className="mt-2">
            {m.warnings.map((w) => (
              <li key={w.kind} className="grid grid-cols-[90px_1fr] gap-4 border-b border-rule py-3">
                <span className="num text-[18px] text-sindoor">{w.count.toLocaleString("en-IN")}</span>
                <span className="text-[16px]">{w.detail}<span className="folio block">{w.kind}</span></span>
              </li>
            ))}
          </ul>
        )}
        <details className="mt-6">
          <summary className="folio cursor-pointer hover:!text-ink">Column mapping per file</summary>
          <div className="mt-3 space-y-4">
            {m.sources.filter((s) => s.columns).map((s) => (
              <div key={s.file} className="num text-[12px] text-ink2">
                <p className="text-ink">{s.file}</p>
                {Object.entries(s.columns!).map(([k, v]) => <p key={k}>{k} ← “{v}”</p>)}
                {!!s.unmappedColumns?.length && <p className="text-ink3">not used: {s.unmappedColumns.join(", ")}</p>}
              </div>
            ))}
          </div>
        </details>
      </section>

      {(m.repeated || m.evidence) && (
        <section className="mt-16 max-w-measure" aria-labelledby="ifms">
          <SectionHead mark="II·a" id="ifms" title="Checked against the city's accounts system" />
          {m.repeated && m.repeated.rows > 0 && (
            <p className="mt-4 text-[17px] text-ink2">
              <strong className="font-medium text-ink">Bills paid in instalments are counted once.</strong> When BBMP pays a bill in two or more transfers, the published payment files print one row per transfer, each repeating the bill's amount. {m.repeated.bills.toLocaleString("en-IN")} bills appear this way, in {m.repeated.rows.toLocaleString("en-IN")} extra rows worth {inr(m.repeated.rs)}. Adding those rows would overstate spending, so each bill is counted once, at its last transfer (whose amount matches the city's accounts system for every such bill), and every transfer row is still listed on the work's page.
            </p>
          )}
          {m.evidence && (
            <>
              <p className="mt-4 text-[17px] text-ink2">
                {m.evidence.matchedBills.toLocaleString("en-IN")} of {m.evidence.ledgerBills.toLocaleString("en-IN")} bills in the ledger were found in an archive of BBMP's IFMS portal by their bill number. For {m.evidence.reconcile.equal.toLocaleString("en-IN")} of them the amount we count equals IFMS's net amount to the rupee. Across all of them we count {inr(m.evidence.reconcile.ledgerRs)} against IFMS's {inr(m.evidence.reconcile.ifmsRs)}.
              </p>
              <p className="mt-4 text-[17px] text-ink2">
                From that archive we link the documents attached to each bill: approvals, tenders, agreements, work orders, measurement books, before/during/after photos, completion certificates and quality reports. Links point to BBMP's own portal; we do not copy the files. <strong className="font-medium text-ink">Left out on purpose:</strong> PAN cards, GST and licence certificates, cancelled cheques, bank guarantees, invoices, and contractor phone numbers and emails, along with untyped "other" attachments that may contain them{m.evidence.droppedByName ? `, and ${m.evidence.droppedByName.toLocaleString("en-IN")} files whose name suggests an identity paper even though they were filed under another type` : ""}.
              </p>
              <p className="mt-4 text-[15px] text-ink3">
                IFMS archive: <a className="link" href="https://github.com/Vonter/blr-municipal-accounts" target="_blank" rel="noreferrer">Vonter/blr-municipal-accounts</a>, compiled from the BBMP IFMS portal and Works Bill Public View, licensed under the Open Database License (ODbL 1.0). The document index derived from it (public/data/evidence/) is shared under the same licence.
              </p>
            </>
          )}
        </section>
      )}
      <AreasMethod />
    </>
  );
}

function AreasMethod() {
  const s = useAreas();
  if (s.status !== "ready") return null;
  const n = s.data.method.nest;
  const line = (r: string, label: string) => n[r] ? `${n[r].inside90} of ${n[r].wards} wards on ${label}` : null;
  return (
    <section className="mt-16 max-w-measure" aria-labelledby="areas-m">
      <SectionHead mark="II·b" id="areas-m" title="One set of places from three ward maps" />
      <p className="mt-4 text-[17px] text-ink2">
        The payment files use three ward maps: 198 wards (the map of the 2015 city election), 243 wards (notified in 2022) and 225 wards (finalised in September 2023). Ward numbers and lines differ between them, so money cannot be added ward by ward. Assembly constituency lines did not change, so JanKharch adds money up by constituency.
      </p>
      <p className="mt-4 text-[17px] text-ink2">
        We checked that this is safe by sampling points inside every ward and finding which constituency on the 2023 map they fall in: {[line("243", "the 2022 map"), line("198", "the 2015 map")].filter(Boolean).join(", and ")} have at least 90% of their area inside one constituency.
        {n["198"] && n["198"].inside90 < n["198"].wards && ` The other ${n["198"].wards - n["198"].inside90} cross a constituency line (the lowest has ${n["198"].lowest}% inside one); each is counted in the constituency that holds most of it, and its card says so.`}
        {" "}Population ({s.data.method.population.toLocaleString("en-IN")}) is the count published with the 2023 ward map; it matches the 2011 Census.
      </p>
      <p className="mt-4 text-[15px] text-ink3">
        Map dates: <a className="link" href="https://opencity.in/explainer-changes-in-the-225-bbmp-wards-between-the-proposed-and-final-delimitations/" target="_blank" rel="noreferrer">OpenCity explainer on the 225-ward delimitation</a>; <a className="link" href="https://www.deccanherald.com/india/karnataka/bengaluru/greater-bengaluru-areas-five-corporations-to-have-369-wards-3803924" target="_blank" rel="noreferrer">Deccan Herald on the 2015 map and the later five-corporation wards</a>. The newest ward lines under the Greater Bengaluru Authority are not yet used in any payment file we have.
      </p>
    </section>
  );
}

function Method() {
  return (
    <>
      <section className="mt-16" aria-labelledby="coverage">
        <SectionHead mark="III" id="coverage" title="The ten stages, and where each would come from" />
        <ol className="mt-2">
          {COVERAGE.map(([stage, source, status], i) => (
            <li key={stage} className="grid grid-cols-[48px_1fr] gap-4 border-b border-rule py-4 sm:grid-cols-[48px_220px_1fr_120px]">
              <span className={`num text-[13px] ${status === "live" || status === "docs" ? "text-sindoor" : "text-ink3"}`}>{roman(i + 1)}</span>
              <span className="text-[18px]">{stage}</span>
              <span className="col-start-2 text-[15px] text-ink2 sm:col-start-auto">{source}</span>
              <span className={`folio col-start-2 sm:col-start-auto sm:text-right ${status === "live" || status === "docs" ? "!text-sindoor" : ""}`}>{STATUS_LABEL[status]}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16 max-w-measure" aria-labelledby="refresh">
        <SectionHead mark="IV" id="refresh" title="Keeping it current" />
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-[17px] text-ink2">
          <li>Download the newest release from OpenCity (its portal blocks automated downloads, so this step is manual).</li>
          <li>Place the files in <span className="num text-[14px]">data/raw/</span> and run <span className="num text-[14px]">npm run data</span>.</li>
          <li>Read <span className="num text-[14px]">data/build-report.txt</span>: every file's column mapping and every row set aside is listed there.</li>
          <li>Commit <span className="num text-[14px]">public/data/</span>; the site rebuilds on push.</li>
        </ol>
        <p className="mt-5 text-[15px] italic text-ink3">
          Checks marked ⚑ are automated patterns (payments above the work-order amount; two bills with the same amount on the same date). They are questions to ask, not findings.
        </p>
      </section>
    </>
  );
}
