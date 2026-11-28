import { Link } from "react-router-dom";
import { Footer } from "../components/Shell";
import { Figure, Folio, Seal, SectionHead, WithData } from "../components/ui";
import { WardMap } from "../components/WardMap";
import { LedgerHead, WorkRow } from "../components/WorkRow";
import { useDataset, type Dataset } from "../data/store";
import { inr, roman } from "../lib/format";

const STAGES: [string, "live" | "pending" | "closed"][] = [
  ["Budget allocation", "pending"],
  ["Approval", "closed"],
  ["Tender published", "pending"],
  ["Tender awarded", "pending"],
  ["Work order", "live"],
  ["Payments", "live"],
  ["Geo-tagged progress", "closed"],
  ["Completion certificate", "closed"],
  ["Audit", "closed"],
  ["Citizen feedback", "pending"],
];

const STATUS_TEXT = { live: "In the ledger", pending: "Next to link", closed: "Not published" };

export default function Landing() {
  const ds = useDataset();
  return (
    <>
      <section className="mx-auto max-w-page px-5 pb-16 pt-14 sm:px-8 sm:pt-20">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_auto]">
          <div>
            <Folio className="animate-ink">Folio I · Bengaluru · {ds ? ds.meta.fys.join(", ") : "public works"}</Folio>
            <h1 className="animate-ink mt-6 max-w-4xl text-[52px] font-normal leading-[0.98] tracking-[-0.03em] sm:text-[84px] lg:text-[104px]" style={{ animationDelay: "60ms" }}>
              Every rupee,<br />
              <em className="text-sindoor">entered</em> in the<br />
              public ledger.
            </h1>
            <p className="animate-ink mt-8 max-w-measure text-[20px] leading-relaxed text-ink2" style={{ animationDelay: "120ms" }}>
              The city's published work orders and payments, copied line by line from the record, arranged ward by ward, and traced back to the file each figure came from.
            </p>
            <div className="animate-ink mt-9 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ animationDelay: "180ms" }}>
              <Link to="/ward" className="btn-ink">Find my ward</Link>
              <Link to="/ledger" className="link font-mono text-[12px] uppercase tracking-[0.12em]">Open the ledger →</Link>
            </div>
          </div>
          <Seal size={190} animate className="hidden justify-self-end lg:block" />
        </div>
      </section>

      <WithData>{ds && <Front ds={ds} />}</WithData>
      <Footer />
    </>
  );
}

function Front({ ds }: { ds: Dataset }) {
  const t = ds.meta.totals;
  const mapWards = ds.mapRegime ? ds.wards.filter((w) => w.regime === ds.mapRegime) : [];
  const flagged = ds.works.filter((w) => w.flags.length).length;

  return (
    <>
      <section className="mx-auto max-w-page px-5 sm:px-8" aria-label="Totals in the ledger">
        <dl className="rule-double grid grid-cols-2 gap-x-6 gap-y-8 pt-6 md:grid-cols-4">
          <Figure label="Paid out, as recorded" value={inr(t.paidRs)} note={`${t.bills.toLocaleString("en-IN")} bill instalments`} />
          <Figure label="Works" value={t.works.toLocaleString("en-IN")} note={(() => {
            const maps = new Set(ds.works.map((w) => w.ward.split(":")[0]).filter((r) => r !== "common")).size;
            return maps > 1 ? `${t.wards} ward numbers across ${maps} ward maps, plus city-wide` : `across ${t.wards} wards`;
          })()} />
          <Figure label="Contractors paid" value={t.contractors.toLocaleString("en-IN")} note="named in the files" />
          <Figure label="Raised for checking" value={flagged.toLocaleString("en-IN")} note={<Link to="/ledger?flags=1" className="link">see which</Link>} accent />
        </dl>
      </section>

      <section className="mx-auto mt-24 max-w-page px-5 sm:px-8" aria-labelledby="latest">
        <SectionHead mark="I" id="latest" title="Latest entries" aside={<Link to="/ledger" className="link">the full ledger →</Link>} />
        <div className="mt-6">
          <LedgerHead />
          <div className="stagger">
            {ds.works.slice(0, 8).map((w) => <WorkRow key={w.id} work={w} ds={ds} />)}
          </div>
        </div>
      </section>

      {mapWards.length > 0 && (
        <section className="mx-auto mt-24 max-w-page px-5 sm:px-8" aria-labelledby="map">
          <SectionHead mark="II" id="map" title="Where it was paid" aside={<Link to="/map" className="link">open the map →</Link>} />
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
            <WardMap wards={mapWards} value={(k) => ds.wardStats.get(k)?.paidRs} className="h-[460px] sm:h-[560px]" interactive={false} />
            <div className="space-y-4">
              <p className="text-[18px] leading-relaxed text-ink2">Each ward is shaded by the money the published bills record as paid there. Unshaded wards have no records in these files, which is not the same as no spending.</p>
              <p className="folio">Boundaries: {ds.mapRegime}-ward map</p>
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto mt-24 max-w-page px-5 sm:px-8" aria-labelledby="trail">
        <SectionHead mark="III" id="trail" title="The ten entries of a public rupee" aside="what is in the ledger today" />
        <ol className="mt-6 grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-5">
          {STAGES.map(([name, status], i) => (
            <li key={name} className="bg-paper p-5">
              <span className={`num text-[13px] ${status === "live" ? "text-sindoor" : "text-ink3"}`}>{roman(i + 1)}</span>
              <p className={`mt-6 text-[19px] leading-tight ${status === "live" ? "" : "text-ink2"}`}>{name}</p>
              <p className={`folio mt-2 ${status === "live" ? "!text-sindoor" : ""}`}>{STATUS_TEXT[status]}</p>
            </li>
          ))}
        </ol>
        <p className="mt-5 max-w-measure text-[17px] text-ink2">
          Two of the ten stages are published in machine-readable form today. The ledger shows the gaps rather than filling them. <Link to="/data" className="link">How the record is compiled.</Link>
        </p>
      </section>
    </>
  );
}
