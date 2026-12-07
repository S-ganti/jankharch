import { Folio, SectionHead, WithData } from "../components/ui";
import { useDataset, type Dataset } from "../data/store";
import { fmtDate, inr, roman } from "../lib/format";

const COVERAGE: [string, string, "live" | "pending" | "closed"][] = [
  ["Budget allocation", "GBA corporation budgets 2026-27 (PDF/XLSX on OpenCity) — to be parsed and linked by ward and head of account", "pending"],
  ["Administrative approval", "Not published in machine-readable form", "closed"],
  ["Tender published", "Karnataka Public Procurement Portal (KPPP) — notices are public; linking by job number pending", "pending"],
  ["Tender awarded", "KPPP — no bulk award export found; RTI is the likely route", "pending"],
  ["Work order", "BBMP/GBA IFMS work-order releases via OpenCity", "live"],
  ["Payments", "BBMP/GBA IFMS bill instalments via OpenCity", "live"],
  ["Geo-tagged progress", "Not published", "closed"],
  ["Completion certificate", "Not published", "closed"],
  ["Audit", "Karnataka State Audit and Accounts Department; CAG local-body reports (years behind, not itemised)", "closed"],
  ["Citizen feedback", "Requires a server; not built", "pending"],
];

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
                  <td className="py-3 pr-4 text-[15px]">{s.kind === "works" ? "Work orders & bills" : "Ward boundaries"}<span className="folio block">{s.regime}{s.regimeNote ? " (inferred)" : ""}</span>{s.regimeNote && <span className="mt-1 block text-[13px] italic text-ink3">{s.regimeNote}</span>}</td>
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
          <div><dt className="folio">Bill rows</dt><dd className="num mt-1 text-[22px]">{m.totals.bills.toLocaleString("en-IN")}</dd></div>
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
    </>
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
              <span className={`num text-[13px] ${status === "live" ? "text-sindoor" : "text-ink3"}`}>{roman(i + 1)}</span>
              <span className="text-[18px]">{stage}</span>
              <span className="col-start-2 text-[15px] text-ink2 sm:col-start-auto">{source}</span>
              <span className={`folio col-start-2 sm:col-start-auto sm:text-right ${status === "live" ? "!text-sindoor" : ""}`}>{status === "live" ? "In the ledger" : status === "pending" ? "Next" : "Not published"}</span>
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
