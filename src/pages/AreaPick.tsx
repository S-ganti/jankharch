import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gate } from "../components/insight";
import { Folio } from "../components/ui";
import { useAreaMap, useAreas } from "../data/store";
import { mapEra, type AreasFile, type Place } from "../data/types";
import { inr } from "../lib/format";
import { containsPoint } from "../lib/geo";

export default function AreaPick() {
  const s = useAreas();
  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
      <Folio>Your area</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Where do you live?</h1>
      <p className="mt-5 max-w-measure text-[19px] text-ink2">
        Type your neighbourhood, or let the browser find you. You will see what the city recorded spending in your part of Bengaluru. Nothing you enter leaves this device.
      </p>
      <div className="mt-8"><Gate s={s}>{s.status === "ready" && <Body a={s.data} />}</Gate></div>
    </div>
  );
}

const fold = (t: string) => t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9ಀ-೿]+/g, " ").trim();

function Body({ a }: { a: AreasFile }) {
  const nav = useNavigate();
  const map = useAreaMap();
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const byId = useMemo(() => new Map(a.areas.map((x) => [x.id, x])), [a]);

  const hits = useMemo(() => {
    const n = fold(q);
    if (n.length < 2) return [];
    const score = (p: Place) => { const f = fold(p[0]); return f === n ? 0 : f.startsWith(n) ? 1 : f.includes(n) ? 2 : 9; };
    const seen = new Set<string>();
    const mapRank = (p: Place) => (p[3] ? ["225", "198", "243"].indexOf(p[3].split(":")[0]) : -1);
    return a.places
      .map((p) => ({ p, s: score(p) }))
      .filter((x) => x.s < 9)
      .sort((x, y) => x.s - y.s || (x.p[2] === "constituency" ? -1 : 0) - (y.p[2] === "constituency" ? -1 : 0) || x.p[0].localeCompare(y.p[0]) || mapRank(x.p) - mapRank(y.p))
      .filter((x) => { const k = `${fold(x.p[0])}|${x.p[1]}`; if (seen.has(k)) return false; seen.add(k); return true; })
      .slice(0, 12)
      .map((x) => x.p);
  }, [a, q]);

  const go = (p: Place) => nav(`/a/${p[1]}${p[3] ? `?n=${encodeURIComponent(p[3])}` : ""}`);

  const locate = () => {
    if (map.status !== "ready") { setMsg("The map is still loading. Try again in a moment."); return; }
    if (!("geolocation" in navigator)) { setMsg("This browser cannot share a location. Type your area instead."); return; }
    setBusy(true); setMsg(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        const w = map.data.find((x) => containsPoint(x, coords.longitude, coords.latitude));
        if (w?.area) nav(`/a/${w.area}?n=${encodeURIComponent(w.key)}`);
        else setMsg("Your position is outside the city limits on the 2023 ward map. Type your area instead.");
      },
      (err) => { setBusy(false); setMsg(err.code === 1 ? "Location permission was declined. Type your area instead." : "Your location could not be read."); },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const wardsPer = Math.round(a.areas.reduce((t, x) => t + x.neighbourhoods.length, 0) / a.areas.length);
  const pops = a.areas.flatMap((x) => x.neighbourhoods.map((n) => n.pop ?? 0)).filter(Boolean).sort((p, q2) => p - q2);
  const wardPop = pops[pops.length >> 1];

  return (
    <>
      <label htmlFor="place" className="folio">Neighbourhood, locality or constituency</label>
      <div className="mt-2 flex flex-wrap gap-3">
        <input id="place" className="field min-w-0 flex-1 !text-[19px]" placeholder="e.g. Koramangala, Malleswaram, Hebbal" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" autoFocus />
        <button className="btn-line" onClick={locate} disabled={busy}>{busy ? "Finding you…" : "Use my location"}</button>
      </div>
      {msg && <p className="mt-3 text-[16px] text-sindoor" role="status">{msg}</p>}
      {q.trim().length >= 2 && (
        <ul className="mt-4" aria-live="polite">
          {hits.length === 0 && <li className="italic text-ink3">No place by that name in the ward maps. Try a nearby locality or your constituency.</li>}
          {hits.map((p) => (
            <li key={`${p[0]}|${p[1]}|${p[3] ?? ""}`}>
              <button onClick={() => go(p)} className="grid w-full grid-cols-[1fr_auto] gap-4 border-b border-rule py-3 text-left hover:text-sindoor">
                <span>
                  <span className="block text-[19px]">{p[0]}</span>
                  <span className="folio !text-ink3">
                    {p[2] === "constituency" ? "Assembly constituency" : `Ward name on the ${mapEra(p[3]!.split(":")[0])}`} · in {byId.get(p[1])?.name} constituency
                  </span>
                </span>
                <span className="self-center text-[14px]">→</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-12 border-2 border-ink p-6 sm:p-8" aria-labelledby="explain">
        <h2 id="explain" className="text-[28px] leading-tight sm:text-[34px]">Wards and constituencies, in one minute</h2>
        <dl className="mt-6 grid gap-6 text-[17px] sm:grid-cols-3">
          <div>
            <dt className="folio !text-sindoor">Constituency</dt>
            <dd className="mt-2 text-ink2">The area that elects your <strong className="font-medium text-ink">MLA</strong> to the state assembly. Bengaluru has {a.areas.length}, with names most people know: Jayanagar, Malleswaram, K.R. Pura. JanKharch adds up spending here.</dd>
          </div>
          <div>
            <dt className="folio !text-sindoor">Ward</dt>
            <dd className="mt-2 text-ink2">The smallest unit of the city government: a few neighbourhoods, around {wardPop ? `${Math.round(wardPop / 1000)},000` : "40,000"} people, meant to elect one <strong className="font-medium text-ink">corporator</strong>. Each constituency holds about {wardsPer} wards.</dd>
          </div>
          <div>
            <dt className="folio !text-sindoor">Why not wards?</dt>
            <dd className="mt-2 text-ink2">Ward lines were redrawn in 2022 and 2023, and the city's payment files still use the 2015, 2022 and 2023 maps side by side. One street can carry three ward numbers. Constituency lines stayed the same, so they are the one way to add everything up.</dd>
          </div>
        </dl>
      </section>

      <section className="mt-12" aria-labelledby="all">
        <h2 id="all" className="folio border-b border-ink pb-2">All {a.areas.length} constituencies</h2>
        <ul className="grid sm:grid-cols-2">
          {[...a.areas].sort((p, q2) => p.name.localeCompare(q2.name)).map((x) => (
            <li key={x.id}>
              <Link to={`/a/${x.id}`} className="grid grid-cols-[1fr_auto] gap-4 border-b border-rule py-3 pr-4 hover:text-sindoor">
                <span><span className="block text-[18px]">{x.name}</span><span className="folio !text-ink3">{x.neighbourhoods.length} wards{x.mp ? ` · ${x.mp} Lok Sabha seat` : ""}</span></span>
                <span className="num self-center text-[13px]">{inr(x.paidRs)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
