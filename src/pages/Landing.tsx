import { Link } from "react-router-dom";
import { Bar, BriefRow, Finding, Gate, duration, per100 } from "../components/insight";
import { Footer } from "../components/Shell";
import { Folio, Seal, SectionHead } from "../components/ui";
import { useBrief, type Brief } from "../data/store";
import { inr, roman } from "../lib/format";

type Cov = NonNullable<Brief["summary"]["city"]["evidence"]>;
/** The ten steps. `docs` = which coverage count shows the step on BBMP's portal. */
const STAGES: { name: string; status: "live" | "docs" | "pending" | "closed"; docs?: keyof Cov }[] = [
  { name: "Budget head", status: "pending" },
  { name: "Administrative approval", status: "docs", docs: "approval" },
  { name: "Tender published", status: "docs", docs: "tender" },
  { name: "Contract signed", status: "docs", docs: "agreement" },
  { name: "Work order", status: "live" },
  { name: "Payments", status: "live" },
  { name: "Photos of the work", status: "docs", docs: "beforeAndAfter" },
  { name: "Completion", status: "docs", docs: "completion" },
  { name: "Quality checks", status: "docs", docs: "quality" },
  { name: "Citizen feedback", status: "closed" },
];
const STATUS_TEXT = { live: "Published as data", docs: "Documents on the city's portal", pending: "Published elsewhere, not yet linked", closed: "Not collected yet" };
const DOC_ROWS: [keyof Cov, string][] = [
  ["approval", "Administrative approval"],
  ["technical", "Technical sanction or estimate"],
  ["tender", "Tender document"],
  ["agreement", "Signed agreement"],
  ["before", "Photo before work"],
  ["during", "Photo during work"],
  ["after", "Photo after work"],
  ["completion", "Completion certificate"],
  ["quality", "Quality or inspection report"],
];

/** "April 2022" from "2022-23" */
const fyStart = (fy: string) => `April ${fy.slice(0, 4)}`;
const fyEnd = (fy: string) => `March ${Number(fy.slice(0, 4)) + 1}`;

export default function Landing() {
  const b = useBrief();
  return (
    <>
      <Gate s={b} rows={10}>{b.status === "ready" && <Front b={b} />}</Gate>
      <Footer />
    </>
  );
}

function Front({ b }: { b: Brief }) {
  const { city: c, fys } = b.summary;
  const first = fys[0], last = fys[fys.length - 1];
  const catMax = c.byCategory[0]?.paidRs ?? 1;
  const fyMax = Math.max(...c.byFy.map((y) => y.paidRs));
  const waitMax = Math.max(...c.wait.buckets.map((x) => x.bills));
  const longWait = c.wait.buckets.filter((x) => /year/.test(x.label)).reduce((t, x) => t + x.share, 0);
  const ev = c.evidence;
  const agencyInTop = c.contractorsTop.some((x) => /^KRIDL\b/i.test(x.name));

  return (
    <>
      {/* ---- the one number */}
      <section className="mx-auto max-w-page px-5 pb-14 pt-12 sm:px-8 sm:pt-16">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_auto]">
          <div>
            <Folio className="animate-ink">Bengaluru · public works · {fyStart(first)} to {fyEnd(last)}</Folio>
            <h1 className="animate-ink mt-6 text-[64px] font-normal leading-[0.95] tracking-[-0.035em] sm:text-[104px] lg:text-[128px]" style={{ animationDelay: "60ms" }}>
              {inr(c.paidRs).replace(" Cr", "")}<span className="text-[0.45em] tracking-[-0.01em] text-ink2"> crore</span>
            </h1>
            <p className="animate-ink mt-6 max-w-[44rem] text-[21px] leading-relaxed sm:text-[24px]" style={{ animationDelay: "120ms" }}>
              is what Bengaluru's own payment records show the city paid for <strong className="font-medium">{c.works.toLocaleString("en-IN")} public works</strong>, roads, drains, streetlights, parks and buildings, between {fyStart(first)} and {fyEnd(last)}.
              <span className="text-ink2"> Here is where it went, who was paid, and what is still not published.</span>
            </p>
            <div className="animate-ink mt-9 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ animationDelay: "180ms" }}>
              <Link to="/area" className="btn-ink">See what was spent where I live</Link>
              <a href="#findings" className="btn-line">What the records show</a>
              <Link to="/city" className="link font-mono text-[12px] uppercase tracking-[0.12em]">Bengaluru in detail →</Link>
            </div>
          </div>
          <Seal size={190} animate className="hidden justify-self-end lg:block" />
        </div>
      </section>

      {/* ---- findings */}
      <section id="findings" className="mx-auto max-w-page scroll-mt-28 px-5 sm:px-8" aria-labelledby="findings-h">
        <SectionHead mark="I" id="findings-h" title="What the records show" aside={`${c.bills.toLocaleString("en-IN")} bills · ${c.contractors.toLocaleString("en-IN")} payees`} />

        <div className="mt-10 space-y-20">
          <Finding
            mark="01" id="f-what"
            claim={<>Roads and drains take most of the money: <span className="text-sindoor">{per100(c.byCategory.filter((x) => /Road|Drain/.test(x.category)).reduce((t, x) => t + x.share, 0))}</span>.</>}
            how={`Each work is sorted by words in its description (a road, a drain, a streetlight). Works that name both a road and a drain are counted together. ${per100(c.byCategory.find((x) => x.category === "Other")?.share ?? 0)} went to works whose description fits no kind.`}
            more={<Link to="/ledger" className="link">Browse works by kind →</Link>}
          >
            {c.byCategory.map((x) => (
              <Bar key={x.category} label={x.category} value={x.paidRs} max={catMax} figure={inr(x.paidRs)} note={`${x.share}% · ${x.works.toLocaleString("en-IN")} works`} to={`/ledger?cat=${encodeURIComponent(x.category)}`} accent={/Road|Drain/.test(x.category)} />
            ))}
          </Finding>

          {c.areas && c.areas.length > 0 && (() => {
            const ranked = [...c.areas].filter((x) => x.perPersonRs).sort((p, q) => q.perPersonRs! - p.perPersonRs!);
            const hi = ranked[0], lo = ranked[ranked.length - 1];
            const show = [...ranked.slice(0, 5), ...ranked.slice(-5)];
            const max = hi.perPersonRs!;
            return (
              <Finding
                mark="02" id="f-areas"
                claim={<>Spending is uneven across the city. Per resident, <span className="text-sindoor">{hi.name}</span> recorded {Math.round(hi.perPersonRs! / lo.perPersonRs!)} times as much as {lo.name}.</>}
                how={<>Bengaluru has {c.areas.length} assembly constituencies, the areas that elect MLAs. Every ward, on each of the three ward maps the city has used, sits inside one, so payments from all years add up there. Per resident uses the 2011 Census population published with the 2023 ward map. Works paid through city-wide offices are left out. The highest and lowest five are shown.</>}
                more={<Link to="/city#q-where" className="link">Compare all {c.areas.length} on the map →</Link>}
              >
                {show.map((x, i) => (
                  <div key={x.id}>
                    {i === 5 && <p className="folio py-2 text-center">· · ·</p>}
                    <Bar label={x.name} value={x.perPersonRs!} max={max} figure={`₹${x.perPersonRs!.toLocaleString("en-IN")}`} note={`${inr(x.paidRs)} · ${x.pop.toLocaleString("en-IN")} people`} to={`/a/${x.id}`} accent={i < 5} />
                  </div>
                ))}
              </Finding>
            );
          })()}

          <Finding
            mark="03" id="f-wait"
            claim={<>Contractors' bills wait a long time to be paid. The typical bill waited <span className="text-sindoor">{duration(c.wait.medianDays)}</span>, and {Math.round(longWait)} in 100 waited more than a year.</>}
            how={`The time between the date a bill was entered in the bill register and the date the money was sent (RTGS). ${c.wait.bills.toLocaleString("en-IN")} of ${c.wait.of.toLocaleString("en-IN")} bills carry both dates. Long waits mean the city owes money for work it has accepted; they do not by themselves show anything improper.`}
          >
            {c.wait.buckets.map((x) => (
              <Bar key={x.label} label={x.label} value={x.bills} max={waitMax} figure={`${x.share}%`} note={`${x.bills.toLocaleString("en-IN")} bills`} accent={/year/.test(x.label)} />
            ))}
            <p className="folio mt-6">Typical wait, by year of payment</p>
            <div className="mt-2 grid grid-cols-2 gap-px bg-rule sm:grid-cols-4">
              {c.byFy.map((y) => (
                <div key={y.fy} className="bg-paper p-3">
                  <p className="folio">FY {y.fy}</p>
                  <p className="num mt-1 text-[18px]">{duration(y.medianWaitDays)}</p>
                </div>
              ))}
            </div>
          </Finding>

          <Finding
            mark="04" id="f-who"
            claim={<>A small group is paid most of the money: <span className="text-sindoor">{c.concentration.halfBy} payees</span> received half of it, out of {c.concentration.total.toLocaleString("en-IN")}.</>}
            how={<>Names as printed in the payment files, which cut them off at about 20 letters; one firm may appear under slightly different spellings. {agencyInTop && "Some payees are public agencies, not private firms: KRIDL is a Karnataka government company. "}Being paid a lot is not wrongdoing; large works go to large firms.</>}
            more={<Link to="/search" className="link">Look up any contractor →</Link>}
          >
            {c.contractorsTop.slice(0, 10).map((x, i) => (
              <Bar key={x.name} label={<><span className="num mr-2 text-[12px] text-ink3">{i + 1}</span>{x.name}</>} value={x.paidRs} max={c.contractorsTop[0].paidRs} figure={inr(x.paidRs)} note={`${x.works} works · ${x.wards ? `${x.wards} ward${x.wards === 1 ? "" : "s"}` : "city-wide only"} · ${x.share}% of all`} to={`/search?q=${encodeURIComponent(x.name)}`} />
            ))}
            <p className="mt-4 text-[15px] text-ink2">The top 10 received {c.concentration.top10Share}% of all money paid; the top 100 received {c.concentration.top100Share}%.</p>
          </Finding>

          <Finding
            mark="05" id="f-wide"
            claim={<><span className="text-sindoor">{per100(c.cityWide.share)}</span> was booked to city-wide offices, not to any ward.</>}
            how="Big projects, flyovers, lakes, major roads, are paid through zone and head-office accounts instead of a ward. They appear under 'City-wide', so a ward's total understates what was spent around it."
          >
            <Bar label="City-wide works" value={c.cityWide.paidRs} max={c.paidRs} figure={inr(c.cityWide.paidRs)} note={`${c.cityWide.works.toLocaleString("en-IN")} works`} accent />
            <Bar label="Ward works" value={c.paidRs - c.cityWide.paidRs} max={c.paidRs} figure={inr(c.paidRs - c.cityWide.paidRs)} note={`${(c.works - c.cityWide.works).toLocaleString("en-IN")} works`} />
            <p className="folio mt-8">The largest single works</p>
            <div className="mt-2">{c.biggest.slice(0, 5).map((w) => <BriefRow key={w.id} w={w} ward={w.wardLabel} />)}</div>
          </Finding>

          <Finding
            mark="06" id="f-years"
            claim="Year by year, as published."
            how="Each year rests on the files the city has released for it. Some years come as one file, later years as several (one for each ward map in use), so compare years with care: a lower year may be a smaller release, not less spending. A bill paid in instalments is counted once, in the year its last transfer was made."
          >
            {c.byFy.map((y) => (
              <Bar key={y.fy} label={`FY ${y.fy}`} value={y.paidRs} max={fyMax} figure={inr(y.paidRs)} note={`${y.works.toLocaleString("en-IN")} works · ${y.files} file${y.files === 1 ? "" : "s"}`} to={`/ledger?fy=${y.fy}`} />
            ))}
          </Finding>

          {ev && (
            <Finding
              mark="07" id="f-docs"
              claim={<>For <span className="text-sindoor">{Math.round((ev.beforeAndAfter / ev.works) * 100)} in 100 works</span>, the city's own portal holds photos from before and after the work. You can open them.</>}
              how={<>BBMP attaches documents to each bill in its accounts system (IFMS). We matched {ev.linked.toLocaleString("en-IN")} of {ev.works.toLocaleString("en-IN")} works to that system by bill number and counted which kinds of document are attached. An attached document is not proof the work was done well: photos are uploaded by the department, and we have not checked what each one shows. Identity papers and contractor contact details are left out.</>}
              more={<Link to="/search" className="link">Open a work to see its documents →</Link>}
            >
              {DOC_ROWS.map(([k, label]) => (
                <Bar key={k} label={label} value={ev[k]} max={ev.works} figure={`${Math.round((ev[k] / ev.works) * 100)} in 100`} note={`${ev[k].toLocaleString("en-IN")} works`} accent={k === "before" || k === "after" || k === "completion"} />
              ))}
            </Finding>
          )}
        </div>
      </section>

      {/* ---- your ward */}
      <section className="mx-auto mt-24 max-w-page px-5 sm:px-8" aria-labelledby="yours">
        <div className="grid gap-8 border-2 border-ink p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="folio">Your area</p>
            <h2 id="yours" className="mt-3 text-[34px] leading-tight sm:text-[44px]">What was spent where you live?</h2>
            <p className="mt-4 max-w-measure text-[18px] text-ink2">
              Type your neighbourhood or let the browser find you. You get a one-page report card for your constituency (the area of your MLA): the money recorded, what it was spent on, the largest works and who was paid, compared with the rest of the city.
            </p>
          </div>
          <Link to="/area" className="btn-ink justify-self-start">Find my area</Link>
        </div>
      </section>

      {/* ---- what is missing */}
      <section className="mx-auto mt-24 max-w-page px-5 sm:px-8" aria-labelledby="trail">
        <SectionHead mark="II" id="trail" title="What is published, and what is not" aside="the ten steps of a public rupee" />
        <p className="mt-5 max-w-measure text-[19px] leading-relaxed">
          A rupee of public works passes ten steps, from the budget to the citizen who uses the road. Only two are published as data you can count; for five more, documents sit on the city's accounts portal, one PDF at a time.
          {" "}<strong className="font-medium">Not one of the {c.works.toLocaleString("en-IN")} works</strong> comes with the amount it was sanctioned for{c.gaps.noWorkOrderAmount === c.works ? "" : ` (${c.gaps.noWorkOrderAmount.toLocaleString("en-IN")} without)`}, so nobody can tell from these files how much of a work is finished or still to be paid.
        </p>
        <ol className="mt-8 grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-5">
          {STAGES.map(({ name, status: st, docs }, i) => {
            const status = st === "docs" && !ev ? "pending" : st;
            const on = status === "live" || status === "docs";
            return (
              <li key={name} className="bg-paper p-5">
                <span className={`num text-[13px] ${on ? "text-sindoor" : "text-ink3"}`}>{roman(i + 1)}</span>
                <p className={`mt-6 text-[19px] leading-tight ${on ? "" : "text-ink2"}`}>{name}</p>
                <p className={`folio mt-2 ${on ? "!text-sindoor" : ""}`}>{STATUS_TEXT[status]}</p>
                {docs && ev && <p className="num mt-1 text-[13px] text-ink2">{Math.round((ev[docs] / ev.works) * 100)} in 100 works{docs === "beforeAndAfter" ? " (before and after)" : ""}</p>}
              </li>
            );
          })}
        </ol>
        <p className="mt-5 text-[16px] text-ink2"><Link to="/city" className="link">The whole city, in detail →</Link> · <Link to="/data" className="link">Where each figure comes from, and how it is checked →</Link></p>
      </section>
    </>
  );
}
