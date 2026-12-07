import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AreaExplorer, perHead } from "../components/AreaExplorer";
import { Footer } from "../components/Shell";
import { Bar, Gate, duration } from "../components/insight";
import { Folio, SectionHead } from "../components/ui";
import { useAreaMap, useAreas, useBrief, useCity, type Brief } from "../data/store";
import { CATEGORIES, type AreasFile, type CityFile, type MapWard } from "../data/types";
import { inr } from "../lib/format";

export default function CityPage() {
  const brief = useBrief();
  const areas = useAreas();
  const city = useCity();
  const map = useAreaMap();
  const all = brief.status !== "ready" ? brief : areas.status !== "ready" ? areas : city.status !== "ready" ? city : map;
  return (
    <>
      <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
        <Folio>Bengaluru in detail · every figure explained</Folio>
        <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Where the city's works money goes</h1>
        <p className="mt-5 max-w-measure text-[19px] text-ink2">
          Seven questions about Bengaluru's public-works payments, each answered from the city's own records. Use the controls to look closer; every chart has a plain sentence and a note on how it was counted.
        </p>
        <div className="mt-10">
          <Gate s={all} rows={12}>
            {brief.status === "ready" && areas.status === "ready" && city.status === "ready" && map.status === "ready" && (
              <Body b={brief} a={areas.data} c={city.data} m={map.data} />
            )}
          </Gate>
        </div>
      </div>
      <Footer />
    </>
  );
}

/** A question, its answer in one sentence, the interactive evidence, and how it was counted. */
function Q({ n, id, q, a, how, children }: { n: string; id: string; q: string; a: ReactNode; how: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rule-double pt-6">
      <p className="num text-[13px] text-sindoor">{n}</p>
      <h2 id={id} className="mt-2 text-[30px] leading-[1.12] tracking-[-0.01em] sm:text-[38px]">{q}</h2>
      <p className="mt-3 max-w-[48rem] text-[20px] leading-relaxed">{a}</p>
      <div className="mt-6">{children}</div>
      <p className="mt-5 max-w-[52rem] text-[15px] leading-relaxed text-ink3"><span className="folio mr-2">How we counted</span>{how}</p>
    </section>
  );
}

function Body({ b, a, c, m }: { b: Brief; a: AreasFile; c: CityFile; m: MapWard[] }) {
  const s = b.summary.city;
  const years = c.fys.length;
  const perYear = s.paidRs / c.population / years;
  return (
    <>
      {/* ---- the numbers in one row */}
      <dl className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
        {[
          ["Paid for public works", inr(s.paidRs), `FY ${c.fys[0]} to ${c.fys[years - 1]}`],
          ["Per resident, per year", perHead(perYear), "2011 Census population"],
          ["Works", s.works.toLocaleString("en-IN"), `${s.bills.toLocaleString("en-IN")} bills`],
          ["Contractors and agencies paid", s.contractors.toLocaleString("en-IN"), `${s.concentration.halfBy} of them got half`],
        ].map(([l, v, n]) => (
          <div key={l} className="bg-paper p-5">
            <dt className="folio">{l}</dt>
            <dd className="num mt-2 text-[26px] leading-none sm:text-[30px]">{v}</dd>
            <dd className="mt-2 text-[13px] text-ink3">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-16 space-y-24">
        <Q n="01" id="q-where" q="Which parts of the city get the most?"
          a={<>Spending is uneven. Pick a year or a kind of work below and compare the 28 constituencies, in total or per resident.</>}
          how={<>Each payment is filed under a ward; each ward, on any of the three ward maps, sits inside one assembly constituency, so payments from all years add up there. Per resident uses the population published with the 2023 ward map (the 2011 Census count). Works paid through city-wide offices are not in any constituency.</>}>
          <AreaExplorer areas={a} city={c} mapWards={m} />
        </Q>

        <Q n="02" id="q-what" q="What is the money spent on, and is that changing?"
          a={<RoadShare c={c} />}
          how="Each work is sorted into a kind by words in its description (road, drain, streetlight, park). A work that names both a road and a drain is counted as 'Roads & drains'. Years rest on different numbers of published files, so a change can reflect what was released.">
          <KindByYear c={c} />
        </Q>

        <Q n="03" id="q-when" q="When in the year is money paid out?"
          a={<MarchSentence c={c} />}
          how="Each bill's payment (RTGS) date, summed by month. The financial year runs April to March. Hover or tap a column for the month's figure.">
          <Monthly c={c} />
        </Q>

        <Q n="04" id="q-wait" q="How long do contractors wait to be paid?"
          a={<>A typical bill waited <strong className="font-medium text-sindoor">{duration(c.waitByFy.all.medianDays)}</strong> between being entered in the bill register and the money going out. Pick a year to compare.</>}
          how="Days from the bill register date to the RTGS payment date, for bills that carry both. 'Typical' is the middle bill. Long waits mean the city owes money for work it has accepted; they are not by themselves a sign of wrongdoing.">
          <Waits c={c} />
        </Q>

        <Q n="05" id="q-who" q="How many firms get most of the money?"
          a={<>Out of {c.payeeCurve.total.toLocaleString("en-IN")} payees, <strong className="font-medium text-sindoor">{s.concentration.halfBy}</strong> received half of all the money. Slide to see any group.</>}
          how="Payees as named in the payment files (cut at about 20 letters, so one firm can appear under two spellings). Some are public agencies, such as KRIDL, a Karnataka government company. Large works go to large firms; concentration is a question to ask, not a finding.">
          <Payees c={c} />
        </Q>

        <Q n="06" id="q-size" q="Are bills mostly small or large?"
          a={<BillSentence c={c} />}
          how="The amount paid on each bill (after deductions). A work is often paid in several bills. Switch between counting bills and counting money.">
          <BillSizes c={c} />
        </Q>

        <Q n="07" id="q-docs" q="Can citizens see proof of the work?"
          a={<>For <strong className="font-medium text-sindoor">{s.evidence ? Math.round((s.evidence.beforeAndAfter / s.evidence.works) * 100) : "—"} in 100</strong> works, the city's accounts portal holds photos from before and after. The share differs by constituency.</>}
          how="Documents attached to each bill in BBMP's accounts system (IFMS), matched by bill number through the Vonter/blr-municipal-accounts archive. An attached photo is the department's own upload, not an independent check that the work was done.">
          <Docs a={a} />
        </Q>
      </div>

      <Glossary />
    </>
  );
}

// ---------------------------------------------------------------- 02 kinds by year
function KindByYear({ c }: { c: CityFile }) {
  const [cat, setCat] = useState<string>("Roads & drains");
  const byFy = useMemo(() => {
    const r: Record<string, number> = {};
    for (const [, fy, k, rs] of c.matrix) if (cat === "all" || k === cat) r[fy] = (r[fy] ?? 0) + rs;
    return r;
  }, [c, cat]);
  const totals = useMemo(() => {
    const r: Record<string, number> = {};
    for (const [, fy, , rs] of c.matrix) r[fy] = (r[fy] ?? 0) + rs;
    return r;
  }, [c]);
  const max = Math.max(1, ...Object.values(byFy));
  return (
    <>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Kind of work">
        <button className="chip" aria-pressed={cat === "all"} onClick={() => setCat("all")}>All kinds</button>
        {CATEGORIES.map((k) => <button key={k} className="chip" aria-pressed={cat === k} onClick={() => setCat(k)}>{k}</button>)}
      </div>
      <div className="mt-4 max-w-3xl">
        {c.fys.map((fy) => (
          <Bar key={fy} label={`FY ${fy}`} value={byFy[fy] ?? 0} max={max} figure={inr(byFy[fy] ?? 0)} note={cat === "all" ? undefined : `${totals[fy] ? Math.round(((byFy[fy] ?? 0) / totals[fy]) * 100) : 0}% of that year`} to={`/ledger?fy=${fy}${cat !== "all" ? `&cat=${encodeURIComponent(cat)}` : ""}`} accent />
        ))}
      </div>
    </>
  );
}

function RoadShare({ c }: { c: CityFile }) {
  const t: Record<string, [number, number]> = {};
  for (const [, fy, k, rs] of c.matrix) { const v = (t[fy] ??= [0, 0]); v[1] += rs; if (/Road|Drain/.test(k)) v[0] += rs; }
  const shares = Object.values(t).map(([r, all]) => (all ? Math.round((r / all) * 100) : 0));
  const lo = Math.min(...shares), hi = Math.max(...shares);
  return <>Roads and drains take {lo >= 50 ? "most of the money every year" : "the largest share"}: between <strong className="font-medium text-sindoor">{lo} and {hi} in 100 rupees</strong>, depending on the year. Choose a kind of work to see how its money moved from year to year.</>;
}

// ---------------------------------------------------------------- 03 months
function MarchSentence({ c }: { c: CityFile }) {
  const full = c.marchShare.filter((x) => x.total > 0).sort((p, q) => q.share - p.share);
  const hi = full[0], lo = full[full.length - 1];
  const top = [...c.monthly].sort((p, q) => q.rs - p.rs)[0];
  const monthName = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  if (!hi) return <>Payments by month.</>;
  return <>It varies sharply. March, the last month of the financial year, took <strong className="font-medium text-sindoor">{Math.round(hi.share)} in 100 rupees</strong> of FY {hi.fy}'s payments but only {Math.round(lo.share)} in 100 in FY {lo.fy} (an even spread would be about 8). The single biggest month was {top ? monthName(top.m) : "—"}.</>;
}

function Monthly({ c }: { c: CityFile }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = c.monthly;
  const max = Math.max(1, ...data.map((d) => d.rs));
  const W = 1000, H = 240, gap = 2;
  const bw = W / data.length;
  const h = hover != null ? data[hover] : null;
  const label = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H + 24}`} className="h-[260px] w-full" role="img" aria-label="Money paid each month" onMouseLeave={() => setHover(null)}>
        <line x1={0} x2={W} y1={H} y2={H} stroke="rgb(var(--ink))" strokeWidth={1} />
        {data.map((d, i) => {
          const bh = (d.rs / max) * (H - 8);
          const march = d.m.endsWith("-03");
          return (
            <g key={d.m} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              <rect x={i * bw} y={0} width={bw} height={H} fill="transparent" />
              <rect x={i * bw + gap / 2} y={H - bh} width={Math.max(1, bw - gap)} height={bh} rx={Math.min(4, bw / 3)} fill={march ? "rgb(var(--sindoor))" : "rgb(var(--ink) / 0.75)"} opacity={hover == null || hover === i ? 1 : 0.45} />
              {d.m.endsWith("-04") && <text x={i * bw} y={H + 16} className="fill-ink3" style={{ font: "11px var(--font-mono, monospace)" }}>Apr {d.m.slice(0, 4)}</text>}
            </g>
          );
        })}
      </svg>
      {h && (
        <div className="pointer-events-none absolute right-0 top-0 border border-ink bg-paper px-3 py-2" role="status">
          <p className="folio">{label(h.m)}</p>
          <p className="num text-[16px]">{inr(h.rs)}</p>
          <p className="text-[13px] text-ink3">{h.bills.toLocaleString("en-IN")} bills</p>
        </div>
      )}
      <p className="mt-2 flex items-center gap-2 text-[13px] text-ink3"><span className="inline-block h-2.5 w-4 bg-sindoor" /> March, the last month of the financial year <span className="ml-4 inline-block h-2.5 w-4 bg-ink/75" /> other months</p>
      <details className="mt-3">
        <summary className="folio cursor-pointer hover:!text-ink">Table: March's share of each year</summary>
        <table className="mt-2 text-[14px]">
          <tbody>{c.marchShare.map((x) => <tr key={x.fy} className="border-b border-rule"><td className="py-1 pr-6">FY {x.fy}</td><td className="num pr-6">{inr(x.rs)}</td><td className="num">{x.share}% of {inr(x.total)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

// ---------------------------------------------------------------- 04 waits
function Waits({ c }: { c: CityFile }) {
  const [fy, setFy] = useState("all");
  const w = c.waitByFy[fy];
  const max = Math.max(1, ...w.buckets.map((x) => x.bills));
  return (
    <>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Year of payment">
        {["all", ...c.fys].map((f) => <button key={f} className="chip" aria-pressed={fy === f} onClick={() => setFy(f)}>{f === "all" ? "All years" : `FY ${f}`}</button>)}
      </div>
      <p className="mt-4 text-[17px]">Typical wait{fy === "all" ? "" : ` for bills paid in FY ${fy}`}: <strong className="num font-medium text-sindoor">{duration(w.medianDays)}</strong> <span className="text-ink3">({w.bills.toLocaleString("en-IN")} bills)</span></p>
      <div className="mt-3 max-w-3xl">
        {w.buckets.map((x) => <Bar key={x.label} label={x.label} value={x.bills} max={max} figure={`${w.bills ? Math.round((x.bills / w.bills) * 100) : 0}%`} note={`${x.bills.toLocaleString("en-IN")} bills`} accent={/year/.test(x.label)} />)}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- 05 payees
function Payees({ c }: { c: CityFile }) {
  const curve = c.payeeCurve.cumShare;
  const [n, setN] = useState(10);
  const share = curve[Math.min(n, curve.length) - 1] ?? 0;
  const W = 1000, H = 220;
  const pts = curve.map((v, i) => `${(i / (curve.length - 1)) * W},${H - (v / 100) * H}`).join(" ");
  const x = ((Math.min(n, curve.length) - 1) / (curve.length - 1)) * W;
  return (
    <div className="max-w-4xl">
      <label htmlFor="payees" className="block text-[18px]">
        The top <strong className="num font-medium">{n}</strong> payee{n === 1 ? "" : "s"} received <strong className="num font-medium text-sindoor">{share}%</strong> of all the money paid.
      </label>
      <input id="payees" type="range" min={1} max={curve.length} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-3 w-full accent-[rgb(var(--sindoor))]" />
      <div className="flex justify-between text-[12px] text-ink3"><span>1</span><span>{curve.length} largest of {c.payeeCurve.total.toLocaleString("en-IN")}</span></div>
      <svg viewBox={`0 0 ${W} ${H + 4}`} className="mt-4 h-[200px] w-full" role="img" aria-label={`Cumulative share of money by the top payees; top ${n} received ${share}%`}>
        {[25, 50, 75, 100].map((g) => <line key={g} x1={0} x2={W} y1={H - (g / 100) * H} y2={H - (g / 100) * H} stroke="rgb(var(--rule))" strokeWidth={1} />)}
        {[25, 50, 75, 100].map((g) => <text key={`t${g}`} x={4} y={H - (g / 100) * H + 12} className="fill-ink3" style={{ font: "11px var(--font-mono, monospace)" }}>{g}%</text>)}
        <polyline points={pts} fill="none" stroke="rgb(var(--ink))" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        <line x1={x} x2={x} y1={0} y2={H} stroke="rgb(var(--sindoor))" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <circle cx={x} cy={H - (share / 100) * H} r={6} fill="rgb(var(--sindoor))" stroke="rgb(var(--paper))" strokeWidth={2} />
      </svg>
      <p className="mt-1 text-[13px] text-ink3">Line: share of all money received by the largest payees, adding one payee at a time, left to right.</p>
    </div>
  );
}

// ---------------------------------------------------------------- 06 bill sizes
function BillSentence({ c }: { c: CityFile }) {
  const bills = c.billSizes.reduce((t, x) => t + x.bills, 0);
  const rs = c.billSizes.reduce((t, x) => t + x.rs, 0);
  const big = c.billSizes.filter((x) => /crore$/.test(x.label) && !/lakh/.test(x.label));
  const bigBills = big.reduce((t, x) => t + x.bills, 0), bigRs = big.reduce((t, x) => t + x.rs, 0);
  return <>Most bills are under ₹1 crore, but most money moves in a few large ones: bills over ₹1 crore are <strong className="font-medium">{Math.round((bigBills / bills) * 100)} in 100</strong> bills but carry <strong className="font-medium text-sindoor">{Math.round((bigRs / rs) * 100)} in 100</strong> rupees.</>;
}

function BillSizes({ c }: { c: CityFile }) {
  const [by, setBy] = useState<"bills" | "rs">("rs");
  const total = c.billSizes.reduce((t, x) => t + (by === "bills" ? x.bills : x.rs), 0);
  const max = Math.max(1, ...c.billSizes.map((x) => (by === "bills" ? x.bills : x.rs)));
  return (
    <>
      <div className="flex gap-1" role="group" aria-label="Count by">
        <button className="chip" aria-pressed={by === "rs"} onClick={() => setBy("rs")}>Count money</button>
        <button className="chip" aria-pressed={by === "bills"} onClick={() => setBy("bills")}>Count bills</button>
      </div>
      <div className="mt-4 max-w-3xl">
        {c.billSizes.map((x) => {
          const v = by === "bills" ? x.bills : x.rs;
          return <Bar key={x.label} label={`Bills ${x.label}`} value={v} max={max} figure={`${Math.round((v / total) * 100)}%`} note={by === "bills" ? `${x.bills.toLocaleString("en-IN")} bills` : inr(x.rs)} accent={by === "rs"} />;
        })}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- 07 documents
function Docs({ a }: { a: AreasFile }) {
  const [what, setWhat] = useState<"beforeAndAfter" | "completion" | "tender">("beforeAndAfter");
  const rows = a.areas.map((x) => ({ x, v: x.evidence.works ? (x.evidence[what] / x.evidence.works) * 100 : 0 })).sort((p, q) => q.v - p.v);
  const labels = { beforeAndAfter: "Before and after photos", completion: "Completion certificate", tender: "Tender document" };
  return (
    <>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Document">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => <button key={k} className="chip" aria-pressed={what === k} onClick={() => setWhat(k)}>{labels[k]}</button>)}
      </div>
      <div className="mt-4 grid gap-x-10 lg:grid-cols-2">
        {rows.map((r) => <Bar key={r.x.id} label={r.x.name} value={r.v} max={100} figure={`${Math.round(r.v)} in 100`} note={`${r.x.evidence.works.toLocaleString("en-IN")} works`} to={`/a/${r.x.id}`} />)}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- glossary
function Glossary() {
  const terms: [string, string][] = [
    ["Paid", "Money sent to the contractor's bank account (RTGS) after deductions such as taxes and security deposits, as printed in the city's payment files."],
    ["Work", "One job number: a road resurfacing, a drain, a park. A work is often paid in several bills, sometimes across years."],
    ["Bill", "One claim by a contractor, entered in the city's bill register and later paid. A bill paid in instalments is counted once."],
    ["Constituency", "The area that elects one MLA. Bengaluru has 28. Their lines did not change when ward lines were redrawn, so money adds up across years here."],
    ["Ward", "The smallest unit of the city government. Bengaluru's payment files use three ward maps: 198 wards (2015 election map), 243 wards (notified 2022) and 225 wards (finalised 2023)."],
    ["City-wide", "Works paid through zone or head-office accounts, not filed under a ward. Usually large projects that cross ward lines."],
    ["Per resident", "Paid divided by population. The population is the 2011 Census count published with the 2023 ward map, so per-person figures are higher than they would be today."],
    ["Wait to be paid", "Days from the bill register date to the RTGS payment date. 'Typical' means the middle bill when all are lined up."],
  ];
  return (
    <section className="mt-24 border border-rule p-6 sm:p-8" aria-labelledby="gloss">
      <SectionHead mark="§" id="gloss" title="What the words mean" />
      <dl className="mt-6 grid gap-6 text-[16px] sm:grid-cols-2 lg:grid-cols-4">
        {terms.map(([t, d]) => <div key={t}><dt className="font-medium">{t}</dt><dd className="mt-1 text-ink2">{d}</dd></div>)}
      </dl>
      <p className="mt-6 text-[14px] text-ink3"><Link to="/data" className="link">Sources, method and what was set aside →</Link></p>
    </section>
  );
}
