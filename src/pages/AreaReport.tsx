import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AreaMap } from "../components/AreaMap";
import { ordinal, perHead } from "../components/AreaExplorer";
import { Footer } from "../components/Shell";
import { Bar, BriefRow, Gate, duration, per100 } from "../components/insight";
import { Folio, SectionHead } from "../components/ui";
import { useAreaMap, useAreas, useBrief } from "../data/store";
import { mapEra, type AreaCard, type AreasFile } from "../data/types";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

export default function AreaReport() {
  const s = useAreas();
  const { id = "" } = useParams();
  return (
    <>
      <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
        <Gate s={s} rows={10}>
          {s.status === "ready" && (s.data.areas.find((a) => a.id === id)
            ? <Card file={s.data} c={s.data.areas.find((a) => a.id === id)!} />
            : <p className="text-[19px]">There is no constituency with that number. <Link to="/area" className="link">Find your area</Link>.</p>)}
        </Gate>
      </div>
      <Footer />
    </>
  );
}

function Card({ file, c }: { file: AreasFile; c: AreaCard }) {
  const [params] = useSearchParams();
  const map = useAreaMap();
  const brief = useBrief();
  const { followed, toggleFollow, homeWard, setHomeWard, showToast } = useApp();
  const key = `area:${c.id}`;
  const fys = file.fys;
  const n = params.get("n");
  const searched = n ? [...c.neighbourhoods, ...c.older].find((x) => x.key === n) : undefined;
  const searchedEra = n ? mapEra(n.split(":")[0]) : "";

  const perPeople = file.areas.map((a) => a.perPersonRs ?? 0).sort((p, q) => p - q);
  const midPer = perPeople[perPeople.length >> 1];
  const fyMax = Math.max(1, ...Object.values(c.byFy));
  const catMax = c.byCategory[0]?.paidRs ?? 1;
  const cityBA = brief.status === "ready" && brief.summary.city.evidence ? Math.round((brief.summary.city.evidence.beforeAndAfter / brief.summary.city.evidence.works) * 100) : undefined;
  const e = c.evidence;
  const in100 = (x: number) => (e.works ? Math.round((x / e.works) * 100) : 0);
  const nbMax = Math.max(1, ...c.neighbourhoods.map((x) => x.paidRs));
  const name = (id: string) => file.areas.find((a) => a.id === id)?.name ?? id;
  const value = useMemo(() => (id: string) => (id === c.id ? 1 : 0.0001), [c.id]);

  return (
    <article>
      <Folio>Constituency report card · area of one MLA</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">{c.name}</h1>
      <p className="mt-3 text-[18px] text-ink2">
        Assembly constituency {c.id}{c.reserved ? ` (seat reserved for ${c.reserved} candidates)` : ""}
        {c.mp ? <> · part of the {c.mp} Lok Sabha seat</> : null} · {c.neighbourhoods.length} wards · {c.pop.toLocaleString("en-IN")} people (2011 Census count)
      </p>
      {searched && (
        <p className="mt-4 inline-block border-l-2 border-sindoor pl-3 text-[16px]">
          <strong className="font-medium">{searched.name}</strong> (ward {searched.no} on the {searchedEra}) is in this constituency.
        </p>
      )}

      <div className="rule-double mt-8 grid gap-10 pt-6 lg:grid-cols-[1fr_360px]">
        <div>
          <p className="max-w-[44rem] text-[22px] leading-relaxed sm:text-[26px]">
            The city's payment records show <strong className="font-medium text-sindoor">{inr(c.paidRs)}</strong> paid for{" "}
            <strong className="font-medium">{c.works.toLocaleString("en-IN")} public works</strong> in {c.name}, FY {fys[0]} to {fys[fys.length - 1]}.
            {c.perPersonRs != null && <> That is <strong className="font-medium">{perHead(c.perPersonRs)} per resident</strong>, the {c.rankPerPerson === 1 ? "highest" : `${ordinal(c.rankPerPerson!)} highest`} of {file.areas.length} constituencies{midPer ? <> (the middle one: {perHead(midPer)})</> : null}.</>}
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <button className="btn-line !min-h-9 !px-3 !text-[11px]" onClick={() => { setHomeWard(key); showToast(`${c.name} is now your area`); }}>{homeWard === key ? "My area ✓" : "Make this my area"}</button>
            <button className="btn-line !min-h-9 !px-3 !text-[11px]" onClick={() => toggleFollow(key, c.name)}>{followed.includes(key) ? "Watching ✓" : "Watch"}</button>
            <Link className="btn-line !min-h-9 !px-3 !text-[11px]" to={`/ledger?area=${c.id}`}>Every entry ({c.works.toLocaleString("en-IN")})</Link>
            <Link className="btn-line !min-h-9 !px-3 !text-[11px]" to={`/map?a=${c.id}`}>Compare on the map</Link>
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-l-2 border-sindoor pl-6 sm:grid-cols-4">
            <div><dt className="folio">Paid</dt><dd className="num mt-1 text-[22px]">{inr(c.paidRs)}</dd><dd className="text-[13px] text-ink3">{ordinal(c.rank!)} of {file.areas.length}</dd></div>
            <div><dt className="folio">Per resident</dt><dd className="num mt-1 text-[22px]">{c.perPersonRs != null ? perHead(c.perPersonRs) : "—"}</dd><dd className="text-[13px] text-ink3">over {fys.length} years</dd></div>
            <div><dt className="folio">Typical wait to be paid</dt><dd className="num mt-1 text-[22px]">{duration(c.medianWaitDays)}</dd></div>
            <div><dt className="folio">Raised for checking</dt><dd className="num mt-1 text-[22px] text-sindoor">{c.flagged}</dd></div>
          </dl>
        </div>
        <div>
          <Gate s={map} rows={4}>
            {map.status === "ready" && (
              <AreaMap wards={map.data} value={value} format={() => ""} areaName={name} selected={c.id} highlight={n} className="h-[340px]" legend="this constituency" label={`Where ${c.name} is in Bengaluru`} />
            )}
          </Gate>
          <p className="mt-2 text-[13px] text-ink3">{searched ? "Dashed: the ward you searched for." : "Outlined: this constituency, on the 2023 ward map."}</p>
        </div>
      </div>

      <div className="mt-16 grid gap-14 lg:grid-cols-2">
        <section aria-labelledby="a-what">
          <SectionHead mark="I" id="a-what" title="What it was spent on" />
          <p className="mt-3 text-[17px] text-ink2">{c.byCategory[0] && <>{c.byCategory[0].category} took {per100(c.byCategory[0].share)} here.</>}</p>
          <div className="mt-3">{c.byCategory.map((x) => <Bar key={x.category} label={x.category} value={x.paidRs} max={catMax} figure={inr(x.paidRs)} note={`${x.share}%`} to={`/ledger?area=${c.id}&cat=${encodeURIComponent(x.category)}`} />)}</div>
        </section>
        <section aria-labelledby="a-year">
          <SectionHead mark="II" id="a-year" title="Year by year" />
          <p className="mt-3 text-[17px] text-ink2">All three ward maps added together. A low year can mean a smaller release of files, not less work.</p>
          <div className="mt-3">{fys.map((fy) => <Bar key={fy} label={`FY ${fy}`} value={c.byFy[fy] ?? 0} max={fyMax} figure={c.byFy[fy] ? inr(c.byFy[fy]) : "—"} to={`/ledger?area=${c.id}&fy=${fy}`} />)}</div>
        </section>
        <section aria-labelledby="a-big">
          <SectionHead mark="III" id="a-big" title="The largest works" />
          <div className="mt-4">{c.biggest.map((w) => <BriefRow key={w.id} w={w} ward={w.wardLabel} />)}</div>
        </section>
        <section aria-labelledby="a-who">
          <SectionHead mark="IV" id="a-who" title="Who was paid most here" />
          <div className="mt-4">{c.contractors.map((x) => <Bar key={x.name} label={x.name} value={x.paidRs} max={c.contractors[0].paidRs} figure={inr(x.paidRs)} note={`${x.share}% of this constituency`} to={`/search?q=${encodeURIComponent(x.name)}`} />)}</div>
        </section>
        {e.works > 0 && (
          <section aria-labelledby="a-docs" className="lg:col-span-2">
            <SectionHead mark="V" id="a-docs" title="Documents you can open" />
            <p className="mt-3 max-w-measure text-[17px] text-ink2">
              For {in100(e.beforeAndAfter)} in 100 works here, the city's accounts portal holds photos from before and after the work{cityBA != null ? ` (city: ${cityBA} in 100)` : ""}. Open any work to see them. They are the department's own uploads, not proof the work was done well.
            </p>
            <div className="mt-3 grid gap-x-10 lg:grid-cols-2">
              {([[e.approval, "Administrative approval"], [e.tender, "Tender document"], [e.agreement, "Signed agreement"], [e.before, "Photo before work"], [e.after, "Photo after work"], [e.completion, "Completion certificate"]] as [number, string][]).map(([v, l]) => (
                <Bar key={l} label={l} value={v} max={e.works} figure={`${in100(v)} in 100`} note={`${v.toLocaleString("en-IN")} of ${e.works.toLocaleString("en-IN")} works`} />
              ))}
            </div>
          </section>
        )}
      </div>

      <section className="mt-16" aria-labelledby="a-nb">
        <SectionHead mark={e.works > 0 ? "VI" : "V"} id="a-nb" title={`The ${c.neighbourhoods.length} wards in ${c.name}`} />
        <p className="mt-3 max-w-measure text-[17px] text-ink2">
          Names from the 2023 ward map. Only the newest payment files (from FY 2024-25) use these wards, so the amounts here are smaller than the constituency total; older payments were filed under the earlier ward lines listed below.
        </p>
        <ul className="mt-4 grid gap-x-10 sm:grid-cols-2">
          {c.neighbourhoods.map((x) => (
            <li key={x.key}>
              <Link to={`/w/${encodeURIComponent(x.key)}`} className={`grid grid-cols-[minmax(0,1fr)_5rem_auto] items-center gap-3 border-b border-rule py-2.5 hover:text-sindoor ${x.key === n ? "text-sindoor" : ""}`}>
                <span className="truncate"><span className="text-[17px]">{x.name}</span>{x.ka && <span className="ml-2 text-[14px] text-ink3" lang="kn">{x.ka}</span>}<span className="folio block !text-ink3">ward {x.no}{x.pop ? ` · ${x.pop.toLocaleString("en-IN")} people` : ""}</span></span>
                <span className="relative h-[6px] bg-rule/60" aria-hidden="true"><span className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${(x.paidRs / nbMax) * 100}%` }} /></span>
                <span className="num text-right text-[13px]">{x.paidRs ? inr(x.paidRs) : "—"}</span>
              </Link>
            </li>
          ))}
        </ul>
        <details className="mt-8" open={!!(n && !n.startsWith("225:"))}>
          <summary className="folio cursor-pointer hover:!text-ink">Earlier ward lines in this constituency · {c.older.length} wards on the 2015 and 2022 maps</summary>
          <p className="mt-3 max-w-measure text-[16px] text-ink2">
            Money paid under the old ward lines, by map: {Object.entries(c.byMap).sort().map(([r, v]) => `${mapEra(r)} ${inr(v)}`).join(" · ")}.
            {c.older.some((o) => o.share != null) && " A few old wards cross into a neighbouring constituency; they are counted where most of their area lies."}
          </p>
          <ul className="mt-3 grid gap-x-10 sm:grid-cols-2">
            {c.older.map((o) => (
              <li key={o.key}>
                <Link to={`/w/${encodeURIComponent(o.key)}`} className={`flex justify-between gap-4 border-b border-rule py-2 hover:text-sindoor ${o.key === n ? "text-sindoor" : ""}`}>
                  <span className="truncate text-[15px]">{o.name} <span className="folio !text-ink3">ward {o.no}, {mapEra(o.regime)}{o.share != null ? ` · ${o.share}% inside` : ""}</span></span>
                  <span className="num shrink-0 text-[13px]">{o.paidRs ? inr(o.paidRs) : "—"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="mt-16 border border-rule p-6" aria-labelledby="a-read">
        <h2 id="a-read" className="folio">How to read this card</h2>
        <dl className="mt-4 grid gap-5 text-[15px] sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="font-medium">Paid</dt><dd className="mt-1 text-ink2">Money sent to contractors after deductions, as printed in the city's payment files, for works filed under a ward in this constituency.</dd></div>
          <div><dt className="font-medium">Per resident</dt><dd className="mt-1 text-ink2">Paid, divided by the people living here according to the 2023 ward map (2011 Census count). Today's population is larger, so the real figure per person is lower.</dd></div>
          <div><dt className="font-medium">Filed under</dt><dd className="mt-1 text-ink2">The ward is chosen by the city when it records the bill. A work can be filed in one ward and sit on a road just outside it.</dd></div>
          <div><dt className="font-medium">Not included</dt><dd className="mt-1 text-ink2">Works paid through zone or head-office accounts (flyovers, lakes, big roads) belong to no ward and are not in any constituency's total.</dd></div>
        </dl>
        <p className="mt-5 text-[14px] text-ink3"><Link to="/data" className="link">Sources and method</Link> · <Link to="/city" className="link">Bengaluru as a whole</Link></p>
      </section>
    </article>
  );
}
