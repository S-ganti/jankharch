import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Empty, Folio, SectionHead, Toggle, WithData } from "../components/ui";
import { WorkRow } from "../components/WorkRow";
import { useAreas, useDataset, wardName, type Dataset } from "../data/store";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

export default function Watchlist() {
  const ds = useDataset();
  const { dark, toggleDark, highContrast, toggleContrast } = useApp();
  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <Folio>Watchlist · kept on this device</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">What you are watching</h1>
      <WithData>{ds && <Body ds={ds} />}</WithData>

      <section className="mt-20 max-w-xl" aria-labelledby="paper">
        <SectionHead mark="IV" id="paper" title="Paper and ink" />
        <div className="mt-4 divide-y divide-rule">
          <Toggle label="Dark paper" checked={dark} onChange={toggleDark} />
          <Toggle label="High contrast" checked={highContrast} onChange={toggleContrast} />
        </div>
        <p className="mt-4 text-[15px] italic text-ink3">Keyboard: Tab moves through every control, Ctrl+K opens search, Esc closes it.</p>
      </section>
    </div>
  );
}

function Body({ ds }: { ds: Dataset }) {
  const { homeWard, followed, saved, toggleFollow } = useApp();
  const wards = useMemo(() => [...new Set([...(homeWard ? [homeWard] : []), ...followed])], [homeWard, followed]);
  const areas = useAreas();
  const areaOf = (k: string) => (k.startsWith("area:") && areas.status === "ready" ? areas.data.areas.find((a) => a.id === k.slice(5)) : undefined);
  const nameOf = (k: string) => (k.startsWith("area:") ? areaOf(k)?.name ?? "Constituency" : wardName(ds, k));
  const wardSet = useMemo(() => {
    const s = new Set<string>();
    for (const k of wards) {
      if (!k.startsWith("area:")) { s.add(k); continue; }
      const a = areas.status === "ready" ? areas.data.areas.find((x) => x.id === k.slice(5)) : undefined;
      if (a) for (const x of [...a.neighbourhoods, ...a.older]) s.add(x.key);
    }
    return s;
  }, [wards, areas]);
  const keptWorks = saved.map((id) => ds.byId.get(id)).filter((w): w is NonNullable<typeof w> => !!w);
  const latest = useMemo(() => {
    return ds.works.filter((w) => wardSet.has(w.ward)).slice(0, 12);
  }, [ds, wardSet]);

  return (
    <>
      <section className="mt-12" aria-labelledby="wards">
        <SectionHead mark="I" id="wards" title="Places" aside={<Link to="/area" className="link">{homeWard ? "change my area" : "choose my area"}</Link>} />
        {wards.length === 0 ? (
          <Empty title="No area chosen yet."><Link to="/area" className="link">Find my area</Link>, or open any constituency's report card and watch it.</Empty>
        ) : (
          <ul className="mt-2">
            {wards.map((k) => {
              const s = ds.wardStats.get(k);
              const a = areaOf(k);
              return (
                <li key={k} className="grid items-baseline gap-2 border-b border-rule py-4 sm:grid-cols-[1fr_auto_auto] sm:gap-8">
                  <Link to={k.startsWith("area:") ? `/a/${k.slice(5)}` : `/w/${encodeURIComponent(k)}`} className="text-[21px] hover:text-sindoor">
                    {nameOf(k)}{k.startsWith("area:") && <span className="folio ml-3">constituency</span>}{k === homeWard && <span className="folio ml-3 !text-sindoor">my area</span>}
                  </Link>
                  <span className="num text-[14px] text-ink2">{a ? `${inr(a.paidRs)} · ${a.works.toLocaleString("en-IN")} works` : s ? `${inr(s.paidRs)} · ${s.works} works` : "no records"}</span>
                  {k !== homeWard && <button className="folio hover:!text-sindoor" onClick={() => toggleFollow(k, nameOf(k))}>stop watching</button>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {latest.length > 0 && (
        <section className="mt-16" aria-labelledby="latest">
          <SectionHead mark="II" id="latest" title="Latest bills in these places" aside={<Link to="/ledger?scope=watched" className="link">all →</Link>} />
          <div className="mt-4">{latest.map((w) => <WorkRow key={w.id} work={w} ds={ds} />)}</div>
        </section>
      )}

      <section className="mt-16" aria-labelledby="kept">
        <SectionHead mark="III" id="kept" title="Kept entries" />
        {keptWorks.length === 0 ? <Empty title="Nothing kept yet.">Use “Keep” on any entry to hold it here.</Empty> : <div className="mt-4">{keptWorks.map((w) => <WorkRow key={w.id} work={w} ds={ds} />)}</div>}
      </section>

      <p className="mt-10 max-w-measure text-[15px] italic text-ink3">
        Alerts by email or push need a server that re-reads the sources and remembers subscribers. This ledger is static, so it cannot send them yet; your watchlist shows what changed whenever you visit.
      </p>
    </>
  );
}
