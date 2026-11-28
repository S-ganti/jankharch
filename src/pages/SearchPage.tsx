import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Empty, Folio, WithData } from "../components/ui";
import { LedgerHead, WorkRow } from "../components/WorkRow";
import { search, useDataset, wardName, type Dataset } from "../data/store";
import { inr } from "../lib/format";

export default function SearchPage() {
  const ds = useDataset();
  return <WithData>{ds && <Body ds={ds} />}</WithData>;
}

function Body({ ds }: { ds: Dataset }) {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [debounced, setDebounced] = useState(q);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(q);
      setParams(q ? { q } : {}, { replace: true });
    }, 200);
    return () => clearTimeout(t);
  }, [q, setParams]);

  const urlQ = params.get("q") ?? "";
  useEffect(() => { setQ((cur) => (cur === urlQ ? cur : urlQ)); }, [urlQ]);

  const r = useMemo(() => search(ds, debounced, 60), [ds, debounced]);

  const suggestions = useMemo(() => {
    const top = [...ds.contractors.values()].sort((a, b) => b.paidRs - a.paidRs).slice(0, 4).map((c) => c.name);
    return ["drain", "footpath", "street light", ...top];
  }, [ds]);

  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <Folio>Search</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Find a record</h1>
      <div className="mt-8 max-w-2xl">
        <label htmlFor="q" className="folio">A ward, contractor, job number or words from the work</label>
        <input id="q" autoFocus className="field mt-2 !text-[26px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. 112, storm water, asphalting" />
        {!debounced && (
          <div className="mt-5 flex flex-wrap gap-1">
            <span className="folio mr-2 pt-2.5">Try</span>
            {suggestions.map((s) => <button key={s} className="chip" aria-pressed={false} onClick={() => setQ(s)}>{s}</button>)}
          </div>
        )}
      </div>

      {debounced && (
        <div className="mt-12 space-y-14">
          {r.wards.length > 0 && (
            <section aria-labelledby="r-wards">
              <h2 id="r-wards" className="folio border-b border-ink pb-2">Wards</h2>
              <ul>
                {r.wards.map((k) => (
                  <li key={k}>
                    <Link to={`/ledger?ward=${encodeURIComponent(k)}`} className="flex justify-between gap-4 border-b border-rule py-3 text-[19px] hover:text-sindoor">
                      <span>{wardName(ds, k)}</span>
                      <span className="num text-[14px] text-ink2">{inr(ds.wardStats.get(k)?.paidRs)} · {ds.wardStats.get(k)?.works} works</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {r.contractors.length > 0 && (
            <section aria-labelledby="r-con">
              <h2 id="r-con" className="folio border-b border-ink pb-2">Contractors</h2>
              <ul>
                {r.contractors.map((c) => (
                  <li key={c.name} className="grid gap-1 border-b border-rule py-3 sm:grid-cols-[1fr_auto] sm:gap-6">
                    <button onClick={() => setQ(c.name)} className="text-left text-[19px] hover:text-sindoor">{c.name}</button>
                    <span className="num text-[14px] text-ink2">{inr(c.paidRs)} · {c.works} works · {c.wards.size} ward{c.wards.size === 1 ? "" : "s"}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {r.works.length > 0 && (
            <section aria-labelledby="r-works">
              <h2 id="r-works" className="folio mb-3 border-b border-ink pb-2">Works · {r.works.length}{r.works.length === 60 ? "+" : ""}</h2>
              <LedgerHead />
              {r.works.map((w) => <WorkRow key={w.id} work={w} ds={ds} />)}
            </section>
          )}

          {r.wards.length + r.contractors.length + r.works.length === 0 && <Empty title={`Nothing in the ledger matches “${debounced}”.`}>Try fewer words, a ward number, or part of a contractor's name.</Empty>}
        </div>
      )}
    </div>
  );
}
