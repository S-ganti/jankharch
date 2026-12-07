import { Link, useParams } from "react-router-dom";
import { Bar, BriefRow, Gate, duration, per100 } from "../components/insight";
import { Folio, SectionHead } from "../components/ui";
import { cardName, useAreas, useBrief, useWardCards } from "../data/store";
import { MAP_ERA, mapEra, type WardCard } from "../data/types";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

export default function WardReport() {
  const { key = "" } = useParams();
  const cs = useWardCards();
  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <Gate s={cs} rows={8}>
        {cs.status === "ready" && (cs.cards[key]
          ? <Card c={cs.cards[key]} cards={cs.cards} />
          : <div><Folio>Ward report card</Folio><p className="mt-6 text-[22px]">No ward “{key}” in the loaded records. <Link to="/area" className="link">Find your area</Link>.</p></div>)}
      </Gate>
    </div>
  );
}

function Card({ c, cards }: { c: WardCard; cards: Record<string, WardCard> }) {
  const brief = useBrief();
  const { followed, toggleFollow, homeWard, setHomeWard, showToast } = useApp();
  const label = cardName(c);
  const areas = useAreas();
  const area = areas.status === "ready" ? areas.data.areas.find((a) => [...a.neighbourhoods, ...a.older].some((x) => x.key === c.key)) : undefined;
  const fys = brief.status === "ready" ? brief.summary.fys : Object.keys(c.byFy).sort();
  const yearsWith = fys.filter((fy) => c.byFy[fy]);
  const fyMax = Math.max(1, ...Object.values(c.byFy));
  const catMax = c.byCategory[0]?.paidRs ?? 1;
  const above = c.rank && c.peers && c.peers > 1 ? Math.round(((c.peers - c.rank) / (c.peers - 1)) * 100) : undefined;
  const others = c.alsoIn.map((k) => cards[k]).filter(Boolean);
  const cityWait = brief.status === "ready" ? brief.summary.city.wait.medianDays : undefined;

  return (
    <article>
      <Folio>Ward report card · {mapEra(c.regime)}</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">{label}</h1>
      {area ? (
        <p className="mt-3 text-[19px] text-ink2">
          In <Link to={`/a/${area.id}`} className="link">{area.name} constituency</Link>. This is a ward on {MAP_ERA[c.regime]?.long ?? mapEra(c.regime)}; the constituency card adds up every map and year.
        </p>
      ) : c.ac ? <p className="mt-3 text-[19px] text-ink2">Assembly constituency: {c.ac}</p> : null}

      {/* ---- the sentence */}
      <div className="rule-double mt-8 grid gap-10 pt-6 lg:grid-cols-[1fr_320px]">
        <div>
          {c.works ? (
            <p className="max-w-[44rem] text-[22px] leading-relaxed sm:text-[26px]">
              The city's payment records show <strong className="font-medium text-sindoor">{inr(c.paidRs)}</strong> paid for{" "}
              <strong className="font-medium">{c.works} public work{c.works === 1 ? "" : "s"}</strong> filed under this ward
              {yearsWith.length ? `, in ${yearsWith.length === 1 ? `FY ${yearsWith[0]}` : `FY ${yearsWith[0]} to ${yearsWith[yearsWith.length - 1]}`}` : ""}.
              {above != null && <> That is more than <strong className="font-medium">{above}%</strong> of the {c.peers} wards on this map{c.peerMedianRs ? <> (the middle ward recorded {inr(c.peerMedianRs)})</> : null}.</>}
            </p>
          ) : (
            <p className="max-w-[44rem] text-[22px] leading-relaxed">
              No payments are filed under this ward number in the files we have. That does not mean nothing was spent here: payments may be filed under the same place on another ward map{others.length ? " (below)" : ""}, or under city-wide offices.
            </p>
          )}
          <div className="mt-7 flex flex-wrap gap-2">
            <button className="btn-line !min-h-9 !px-3 !text-[11px]" onClick={() => toggleFollow(c.key, label)}>{followed.includes(c.key) ? "Watching ✓" : "Watch this ward"}</button>
            <button className="btn-line !min-h-9 !px-3 !text-[11px]" onClick={() => { setHomeWard(c.key); showToast(`${label} is now your ward`); }}>{homeWard === c.key ? "My ward ✓" : "Make this my ward"}</button>
            {c.works > 0 && <Link className="btn-line !min-h-9 !px-3 !text-[11px]" to={`/ledger?ward=${encodeURIComponent(c.key)}`}>Every entry ({c.works})</Link>}
            {c.hasBoundary && <Link className="btn-line !min-h-9 !px-3 !text-[11px]" to={`/map?w=${encodeURIComponent(c.key)}`}>On the map</Link>}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 self-start border-l-2 border-sindoor pl-6">
          <div><dt className="folio">Paid</dt><dd className="num mt-1 text-[24px]">{inr(c.paidRs)}</dd></div>
          <div><dt className="folio">Works</dt><dd className="num mt-1 text-[24px]">{c.works}</dd></div>
          <div><dt className="folio">Typical wait to be paid</dt><dd className="num mt-1 text-[24px]">{duration(c.medianWaitDays)}</dd>{cityWait != null && c.medianWaitDays != null && <dd className="text-[13px] text-ink3">city: {duration(cityWait)}</dd>}</div>
          <div><dt className="folio">Raised for checking</dt><dd className="num mt-1 text-[24px] text-sindoor">{c.flagged}</dd></div>
        </dl>
      </div>

      {c.works > 0 && (
        <div className="mt-16 grid gap-14 lg:grid-cols-2">
          <section aria-labelledby="w-what">
            <SectionHead mark="I" id="w-what" title="What it was spent on" />
            <p className="mt-3 text-[17px] text-ink2">{c.byCategory[0] && <>{c.byCategory[0].category} took {per100(c.byCategory[0].share)} here.</>}</p>
            <div className="mt-3">{c.byCategory.map((x) => <Bar key={x.category} label={x.category} value={x.paidRs} max={catMax} figure={inr(x.paidRs)} note={`${x.share}%`} />)}</div>
          </section>

          <section aria-labelledby="w-year">
            <SectionHead mark="II" id="w-year" title="Year by year" />
            <p className="mt-3 text-[17px] text-ink2">Years with nothing filed under this ward number are left empty; that ward map may not have been in use that year.</p>
            <div className="mt-3">{fys.map((fy) => <Bar key={fy} label={`FY ${fy}`} value={c.byFy[fy] ?? 0} max={fyMax} figure={c.byFy[fy] ? inr(c.byFy[fy]) : "—"} />)}</div>
          </section>

          <section aria-labelledby="w-big">
            <SectionHead mark="III" id="w-big" title="The largest works" />
            <div className="mt-4">{c.biggest.map((w) => <BriefRow key={w.id} w={w} />)}</div>
          </section>

          <section aria-labelledby="w-who">
            <SectionHead mark="IV" id="w-who" title="Who was paid most here" />
            <div className="mt-4">{c.contractors.map((x) => <Bar key={x.name} label={x.name} value={x.paidRs} max={c.contractors[0].paidRs} figure={inr(x.paidRs)} note={`${x.share}% of this ward`} to={`/search?q=${encodeURIComponent(x.name)}`} />)}</div>
          </section>

          {c.evidence && c.evidence.works > 0 && (() => {
            const e = c.evidence;
            const in100 = (n: number) => Math.round((n / e.works) * 100);
            const few = e.works < 20;
            const share = (n: number) => (few ? `${n} of ${e.works}` : `${in100(n)} in 100`);
            const cityBA = brief.status === "ready" && brief.summary.city.evidence ? Math.round((brief.summary.city.evidence.beforeAndAfter / brief.summary.city.evidence.works) * 100) : undefined;
            const rows: [number, string][] = [
              [e.approval, "Administrative approval"],
              [e.tender, "Tender document"],
              [e.before, "Photo before work"],
              [e.after, "Photo after work"],
              [e.completion, "Completion certificate"],
              [e.quality, "Quality or inspection report"],
            ];
            return (
              <section aria-labelledby="w-docs" className="lg:col-span-2">
                <SectionHead mark="V" id="w-docs" title="Documents you can open" />
                <p className="mt-3 max-w-measure text-[17px] text-ink2">
                  For {share(e.beforeAndAfter)} works here, the city's accounts portal holds photos from before and after the work{cityBA != null ? ` (city: ${cityBA} in 100)` : ""}. Open any work on this card to see its documents. They are the department's own uploads; an attached file is not proof the work was done well.
                </p>
                <div className="mt-3">{rows.map(([n, label]) => <Bar key={label} label={label} value={n} max={e.works} figure={share(n)} note={few ? undefined : `${n} of ${e.works} works`} />)}</div>
              </section>
            );
          })()}
        </div>
      )}

      {others.length > 0 && (
        <section className="mt-16" aria-labelledby="w-also">
          <SectionHead mark={c.evidence?.works ? "VI" : "V"} id="w-also" title="The same place on the other ward maps" />
          <p className="mt-3 max-w-measure text-[17px] text-ink2">Bengaluru's wards were redrawn, and payment files use different maps in different years. These wards cover the centre of this one; their records are kept separate, not added together.</p>
          <ul className="mt-4">
            {others.map((o) => (
              <li key={o.key}>
                <Link to={`/w/${encodeURIComponent(o.key)}`} className="grid grid-cols-[1fr_auto] gap-4 border-b border-rule py-3 hover:text-sindoor">
                  <span><span className="block text-[19px]">{cardName(o)}</span><span className="folio !text-ink3">{mapEra(o.regime)} · {o.works} works</span></span>
                  <span className="num self-center text-[14px]">{o.works ? inr(o.paidRs) : "no records"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16 border border-rule p-6" aria-labelledby="w-read">
        <h2 id="w-read" className="folio">How to read this card</h2>
        <dl className="mt-4 grid gap-5 text-[15px] sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="font-medium">Paid</dt><dd className="mt-1 text-ink2">Money sent to the contractor after deductions (taxes, deposits), as printed in the city's payment files.</dd></div>
          <div><dt className="font-medium">A work</dt><dd className="mt-1 text-ink2">One job number. A work is often paid in several bills, sometimes across years.</dd></div>
          <div><dt className="font-medium">Wait to be paid</dt><dd className="mt-1 text-ink2">Days from the bill entering the bill register to the money being sent. “Typical” is the middle bill.</dd></div>
          <div><dt className="font-medium">Raised for checking</dt><dd className="mt-1 text-ink2">Automated patterns worth a second look, such as two bills of the same amount on the same day. Not findings of wrongdoing.</dd></div>
        </dl>
        <p className="mt-5 text-[14px] text-ink3">Works paid through zone or head-office accounts are filed as city-wide and are not in this card. <Link to="/data" className="link">Sources and method</Link>.</p>
      </section>
    </article>
  );
}
