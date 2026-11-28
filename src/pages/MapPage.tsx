import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Folio, WithData } from "../components/ui";
import { WardMap } from "../components/WardMap";
import { WorkRow } from "../components/WorkRow";
import { useDataset, wardName, type Dataset } from "../data/store";
import { CATEGORIES } from "../data/types";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

export default function MapPage() {
  const ds = useDataset();
  return <WithData>{ds && <Body ds={ds} />}</WithData>;
}

function Body({ ds }: { ds: Dataset }) {
  const { followed, toggleFollow, homeWard, setHomeWard, showToast } = useApp();
  const [params, setParams] = useSearchParams();
  const selected = params.get("w");
  const setSelected = (k: string | null) => {
    const next = new URLSearchParams(params);
    if (k) next.set("w", k); else next.delete("w");
    setParams(next, { replace: true });
  };
  const [filter, setFilter] = useState("");

  // Ward maps with a published boundary file. A selected ward shows on its own map.
  const boundaryRegimes = useMemo(() => [...new Set(ds.wards.map((w) => w.regime))].sort(), [ds]);
  const selRegime = selected?.split(":")[0];
  const asked = params.get("m");
  const regime = selRegime && boundaryRegimes.includes(selRegime) ? selRegime
    : asked && boundaryRegimes.includes(asked) ? asked : ds.mapRegime;
  const setRegime = (r: string) => {
    const next = new URLSearchParams(params);
    next.set("m", r); next.delete("w");
    setParams(next, { replace: true });
  };
  const wards = useMemo(() => (regime ? ds.wards.filter((w) => w.regime === regime) : []), [ds, regime]);

  // Every ward that has records, for the accessible list (includes regimes without boundaries).
  const listed = useMemo(() => {
    const keys = [...ds.wardStats.keys()].filter((k) => k !== "common");
    return keys
      .map((k) => ({ key: k, label: wardName(ds, k), paid: ds.wardStats.get(k)!.paidRs }))
      .filter((r) => r.label.toLowerCase().includes(filter.trim().toLowerCase()))
      .sort((a, b) => b.paid - a.paid);
  }, [ds, filter]);

  const stat = selected ? ds.wardStats.get(selected) : undefined;
  const label = selected ? wardName(ds, selected) : "";
  const recent = selected ? ds.works.filter((w) => w.ward === selected).slice(0, 6) : [];
  const topContractors = stat ? [...stat.contractors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5) : [];
  const catMax = stat ? Math.max(1, ...Object.values(stat.byCategory).map((v) => v ?? 0)) : 1;

  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <Folio>Map · {regime ? `${regime}-ward boundaries` : "no boundary file loaded"}</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Where it was paid</h1>

      <div className="rule-double mt-8 grid gap-10 pt-6 lg:grid-cols-[1fr_380px]">
        <div>
          {boundaryRegimes.length > 1 && (
            <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Ward map">
              <span className="folio mr-1">Ward map</span>
              {boundaryRegimes.map((r) => (
                <button key={r} className="chip" aria-pressed={regime === r} onClick={() => setRegime(r)}>{r} wards</button>
              ))}
            </div>
          )}
          <WardMap wards={wards} value={(k) => ds.wardStats.get(k)?.paidRs} selected={selected} onSelect={setSelected} className="h-[520px] sm:h-[680px]" />
          <p className="mt-3 text-[15px] italic text-ink3">Unshaded: no records in the loaded files. Works in regimes without a published boundary file appear in the list but not on the map.</p>
        </div>

        <aside aria-live="polite">
          {stat && selected ? (
            <div className="animate-ink">
              <div className="flex items-start justify-between gap-4 border-b border-ink pb-3">
                <h2 className="text-[30px] leading-tight">{label}</h2>
                <button onClick={() => setSelected(null)} className="folio pt-2 hover:!text-ink" aria-label="Close ward">close ×</button>
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-4">
                <div><dt className="folio">Paid</dt><dd className="num mt-1 text-[20px]">{inr(stat.paidRs)}</dd></div>
                <div><dt className="folio">Works</dt><dd className="num mt-1 text-[20px]">{stat.works}</dd></div>
                <div><dt className="folio">Raised</dt><dd className="num mt-1 text-[20px] text-sindoor">{stat.flagged}</dd></div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-2">
                <button className="btn-line !min-h-9 !px-3 !text-[11px]" onClick={() => toggleFollow(selected, label)}>{followed.includes(selected) ? "Watching ✓" : "Watch this ward"}</button>
                <button className="btn-line !min-h-9 !px-3 !text-[11px]" onClick={() => { setHomeWard(selected); showToast(`${label} is now your ward`); }}>{homeWard === selected ? "My ward ✓" : "Make my ward"}</button>
              </div>

              <h3 className="folio mt-8 border-b border-rule pb-1.5">By sector (keyword-based)</h3>
              <ul className="mt-3 space-y-2">
                {CATEGORIES.filter((c) => stat.byCategory[c]).sort((a, b) => (stat.byCategory[b] ?? 0) - (stat.byCategory[a] ?? 0)).map((c) => (
                  <li key={c} className="grid grid-cols-[90px_1fr_80px] items-center gap-3 text-[15px]">
                    <span>{c}</span>
                    <span className="h-[3px] bg-rule"><span className="block h-full bg-ink" style={{ width: `${((stat.byCategory[c] ?? 0) / catMax) * 100}%` }} /></span>
                    <span className="num text-right text-[13px]">{inr(stat.byCategory[c])}</span>
                  </li>
                ))}
              </ul>

              {topContractors.length > 0 && (
                <>
                  <h3 className="folio mt-8 border-b border-rule pb-1.5">Largest contractors here</h3>
                  <ol className="mt-2">
                    {topContractors.map(([name, rs]) => (
                      <li key={name} className="flex justify-between gap-4 border-b border-rule py-2 text-[15px]">
                        <Link to={`/search?q=${encodeURIComponent(name)}`} className="link truncate">{name}</Link>
                        <span className="num shrink-0 text-[13px]">{inr(rs)}</span>
                      </li>
                    ))}
                  </ol>
                </>
              )}

              <Link to={`/ledger?ward=${encodeURIComponent(selected)}`} className="btn-ink mt-8 w-full">Open this ward's ledger</Link>
            </div>
          ) : (
            <div>
              <label htmlFor="ward-filter" className="folio">Wards with records · {listed.length}</label>
              <input id="ward-filter" className="field mt-2" placeholder="filter by name or number" value={filter} onChange={(e) => setFilter(e.target.value)} />
              <ol className="mt-3 max-h-[560px] overflow-y-auto">
                {listed.map((r) => (
                  <li key={r.key}>
                    <button onClick={() => setSelected(r.key)} className="flex w-full justify-between gap-4 border-b border-rule py-2.5 text-left text-[16px] hover:text-sindoor">
                      <span className="truncate">{r.label}</span>
                      <span className="num shrink-0 text-[13px] text-ink2">{inr(r.paid)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </aside>
      </div>

      {recent.length > 0 && selected && (
        <section className="mt-16" aria-label={`Latest entries in ${label}`}>
          <h2 className="rule-double pt-4 text-[28px]">Latest in {label}</h2>
          <div className="mt-4">{recent.map((w) => <WorkRow key={w.id} work={w} ds={ds} showWard={false} />)}</div>
        </section>
      )}
    </div>
  );
}
