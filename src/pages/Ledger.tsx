import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Empty, Figure, Folio, WithData } from "../components/ui";
import { LedgerHead, WorkRow } from "../components/WorkRow";
import { useAreas, useDataset, wardName, type Dataset } from "../data/store";
import { CATEGORIES, type Category } from "../data/types";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

type Sort = "latest" | "largest";
const PAGE = 40;

export default function Ledger() {
  const ds = useDataset();
  return <WithData>{ds && <LedgerBody ds={ds} />}</WithData>;
}

function LedgerBody({ ds }: { ds: Dataset }) {
  const { homeWard, followed } = useApp();
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);

  const ward = params.get("ward");
  const area = params.get("area");
  const scope = params.get("scope") ?? (ward ? "ward" : area ? "area" : "city"); // city | ward | area | mine | watched
  const areas = useAreas();
  // "area:<id>" keys (constituencies) expand to every ward inside them, on all three maps
  const areaWards = useMemo(() => {
    const m = new Map<string, string[]>();
    if (areas.status === "ready") for (const a of areas.data.areas) m.set(a.id, [...a.neighbourhoods.map((x) => x.key), ...a.older.map((x) => x.key)]);
    return m;
  }, [areas]);
  const areaName = (id: string) => (areas.status === "ready" ? areas.data.areas.find((a) => a.id === id)?.name : undefined) ?? `Constituency ${id}`;
  const expand = (k: string) => (k.startsWith("area:") ? areaWards.get(k.slice(5)) ?? [] : [k]);
  const placeName = (k: string) => (k.startsWith("area:") ? areaName(k.slice(5)) : wardName(ds, k));
  const cat = (params.get("cat") as Category | null) ?? null;
  const fy = params.get("fy");
  const flagsOnly = params.get("flags") === "1";
  const sort = (params.get("sort") as Sort | null) ?? "latest";

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v == null || v === "") next.delete(k);
    else next.set(k, v);
    if (k === "scope" && v !== "ward") next.delete("ward");
    if (k === "scope" && v !== "area") next.delete("area");
    setParams(next, { replace: true });
    setShown(PAGE);
  };

  const scopeWards = useMemo<Set<string> | null>(() => {
    if (scope === "ward" && ward) return new Set([ward]);
    if (scope === "area" && area) return new Set(expand(`area:${area}`));
    if (scope === "mine" && homeWard) return new Set(expand(homeWard));
    if (scope === "watched") return new Set([...(homeWard ? [homeWard] : []), ...followed].flatMap(expand));
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, ward, area, homeWard, followed, areaWards]);

  const list = useMemo(() => {
    let l = ds.works;
    if (scopeWards) l = l.filter((w) => scopeWards.has(w.ward));
    if (cat) l = l.filter((w) => w.category === cat);
    if (fy) l = l.filter((w) => w.fy === fy);
    if (flagsOnly) l = l.filter((w) => w.flags.length);
    if (sort === "largest") l = [...l].sort((a, b) => b.paidRs - a.paidRs);
    return l;
  }, [ds, scopeWards, cat, fy, flagsOnly, sort]);

  const paid = list.reduce((s, w) => s + w.paidRs, 0);
  const title =
    scope === "ward" && ward ? wardName(ds, ward)
    : scope === "area" && area ? `${areaName(area)} constituency`
    : scope === "mine" ? (homeWard ? `My area · ${placeName(homeWard)}` : "My area")
    : scope === "watched" ? "Places I watch"
    : "The city ledger";

  const needsHome = scope === "mine" && !homeWard;
  const needsWatch = scope === "watched" && !homeWard && followed.length === 0;

  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <header>
        <Folio>Ledger · {fy ?? ds.meta.fys.join(", ")}</Folio>
        <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">{title}</h1>
        <dl className="rule-double mt-8 grid grid-cols-3 gap-6 pt-5">
          <Figure label="Works" value={list.length.toLocaleString("en-IN")} />
          <Figure label="Paid" value={inr(paid)} />
          <Figure label="Raised" value={list.filter((w) => w.flags.length).length.toLocaleString("en-IN")} accent />
        </dl>
      </header>

      {/* Filters */}
      <div className="sticky top-[84px] z-30 -mx-5 mt-8 border-y border-ink bg-paper/95 px-5 backdrop-blur-sm sm:-mx-8 sm:px-8">
        <div className="flex items-center gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
          <span className="folio mr-2 shrink-0">Scope</span>
          {[["city", "City"], ["mine", "My area"], ["watched", "Watched"]].map(([v, l]) => (
            <button key={v} className="chip" aria-pressed={scope === v} onClick={() => set("scope", v)}>{l}</button>
          ))}
          {scope === "ward" && ward && <button className="chip" aria-pressed onClick={() => set("scope", "city")}>{wardName(ds, ward)} ×</button>}
          {scope === "area" && area && <button className="chip" aria-pressed onClick={() => set("scope", "city")}>{areaName(area)} ×</button>}
          <span className="mx-2 h-5 w-px shrink-0 bg-rule" aria-hidden="true" />
          <button className="chip" aria-pressed={flagsOnly} onClick={() => set("flags", flagsOnly ? null : "1")}>⚑ Raised only</button>
          <span className="mx-2 h-5 w-px shrink-0 bg-rule" aria-hidden="true" />
          {CATEGORIES.map((c) => (
            <button key={c} className="chip" aria-pressed={cat === c} onClick={() => set("cat", cat === c ? null : c)}>{c}</button>
          ))}
          <span className="ml-auto flex shrink-0 items-center gap-3 pl-4">
            {ds.meta.fys.length > 1 && (
              <select aria-label="Financial year" value={fy ?? ""} onChange={(e) => set("fy", e.target.value || null)} className="border-0 bg-transparent font-mono text-[11.5px] uppercase tracking-[0.08em] text-ink2">
                <option value="">All years</option>
                {ds.meta.fys.map((y) => <option key={y} value={y}>FY {y}</option>)}
              </select>
            )}
            <select aria-label="Sort" value={sort} onChange={(e) => set("sort", e.target.value)} className="border-0 bg-transparent font-mono text-[11.5px] uppercase tracking-[0.08em] text-ink2">
              <option value="latest">Latest bill</option>
              <option value="largest">Largest paid</option>
            </select>
          </span>
        </div>
      </div>

      <div className="mt-8">
        {needsHome ? (
          <Empty title="You have not chosen your area yet."><Link to="/area" className="link">Find my area</Link></Empty>
        ) : needsWatch ? (
          <Empty title="You are not watching any place.">Open a constituency's report card and choose “Watch”.</Empty>
        ) : list.length === 0 ? (
          <Empty title="No entry matches these filters." />
        ) : (
          <>
            <LedgerHead />
            {list.slice(0, shown).map((w) => <WorkRow key={w.id} work={w} ds={ds} showWard={scope !== "ward"} />)}
            {shown < list.length && (
              <div className="mt-10 text-center">
                <button className="btn-line" onClick={() => setShown((n) => n + PAGE)}>Turn the page · {Math.min(PAGE, list.length - shown)} more</button>
                <p className="folio mt-3">{shown.toLocaleString("en-IN")} of {list.length.toLocaleString("en-IN")} shown</p>
              </div>
            )}
          </>
        )}
      </div>

      <p className="mt-12 max-w-measure text-[15px] italic text-ink3">
        Sectors are assigned by keywords in the work description and are approximate. ⚑ marks an automated pattern worth asking about, not a finding of wrongdoing.
      </p>
    </div>
  );
}
