import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Gate } from "../components/insight";
import { Folio } from "../components/ui";
import { cardName, useBounds, useWardCards } from "../data/store";
import type { WardCard } from "../data/types";
import { inr } from "../lib/format";
import { containsPoint } from "../lib/geo";

type Method = "gps" | "name" | "number";
const MAP_ORDER = ["225", "243", "198"];
const byMap = (a: WardCard, b: WardCard) => MAP_ORDER.indexOf(a.regime) - MAP_ORDER.indexOf(b.regime);

export default function WardPick() {
  const cs = useWardCards();
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <Folio>Your ward</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Where do you live?</h1>
      <p className="mt-5 max-w-measure text-[19px] text-ink2">
        Find your ward to see what the city recorded spending there. Nothing you enter leaves this device.
      </p>
      <div className="mt-8"><Gate s={cs}>{cs.status === "ready" && <Body cards={cs.cards} />}</Gate></div>
    </div>
  );
}

function Body({ cards }: { cards: Record<string, WardCard> }) {
  const bounds = useBounds();
  const [method, setMethod] = useState<Method>("name");
  const [found, setFound] = useState<WardCard[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [num, setNum] = useState("");
  const [regime, setRegime] = useState("225");

  const all = useMemo(() => Object.values(cards), [cards]);
  const maps = useMemo(() => [...new Set(all.map((c) => c.regime))].sort((a, b) => MAP_ORDER.indexOf(a) - MAP_ORDER.indexOf(b)), [all]);

  const locate = () => {
    if (bounds.status !== "ready") { setMsg("Ward boundaries are still loading. Try again in a moment."); return; }
    if (!("geolocation" in navigator)) { setMsg("This browser cannot share a location. Search by name instead."); return; }
    setBusy(true); setMsg(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        const hits = bounds.wards.filter((w) => containsPoint(w, coords.longitude, coords.latitude)).map((w) => cards[w.key]).filter(Boolean).sort(byMap);
        if (hits.length) setFound(hits);
        else setMsg("Your position is not inside any Bengaluru ward boundary we have. Search by name instead.");
      },
      (err) => { setBusy(false); setMsg(err.code === 1 ? "Location permission was declined. Search by name or number instead." : "Your location could not be read."); },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const named = useMemo(() => {
    const n = name.trim().toLowerCase();
    if (n.length < 2) return [];
    // ward-name matches first, then wards that only share the constituency name
    const score = (c: WardCard) => (c.name?.toLowerCase() === n ? 0 : c.name?.toLowerCase().includes(n) ? 1 : 2);
    return all.filter((c) => score(c) < 2 || (c.ac ?? "").toLowerCase().includes(n)).sort((a, b) => score(a) - score(b) || byMap(a, b)).slice(0, 20);
  }, [all, name]);

  const byNumber = () => {
    const c = cards[`${regime}:${parseInt(num, 10)}`];
    if (c) { setFound([c, ...c.alsoIn.map((k) => cards[k]).filter(Boolean)].sort(byMap)); setMsg(null); }
    else setMsg(`There is no ward ${num} on the ${regime}-ward map.`);
  };

  return (
    <>
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="How to find your ward">
        {([["name", "Area or ward name"], ["gps", "Use my location"], ["number", "Ward number"]] as [Method, string][]).map(([m, l]) => (
          <button key={m} role="tab" aria-selected={method === m} aria-pressed={method === m} className="chip" onClick={() => { setMethod(m); setMsg(null); }}>{l}</button>
        ))}
      </div>

      <div className="mt-6 min-h-[120px]">
        {method === "name" && (
          <div>
            <label className="block">
              <span className="folio">Area, ward or constituency name</span>
              <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Domlur, Hebbal, Malleswaram" autoFocus />
            </label>
            <ul className="mt-3">
              {named.map((c) => <CardLink key={c.key} c={c} />)}
              {name.trim().length >= 2 && !named.length && <li className="py-3 italic text-ink3">No ward or constituency of that name. Try a nearby area, or use your location.</li>}
            </ul>
          </div>
        )}
        {method === "gps" && (
          <div>
            <p className="text-[17px] text-ink2">Your browser will ask once to share your position. It is matched against the published ward boundaries on this device and is not sent anywhere.</p>
            <button className="btn-ink mt-5" onClick={locate} disabled={busy}>{busy ? "Reading position…" : "Find my ward"}</button>
          </div>
        )}
        {method === "number" && (
          <div className="flex flex-wrap items-end gap-4">
            <label className="block">
              <span className="folio">Ward map</span>
              <select value={regime} onChange={(e) => setRegime(e.target.value)} className="field mt-1 !w-auto pr-6">
                {maps.map((r) => <option key={r} value={r}>{r} wards</option>)}
              </select>
            </label>
            <label className="block flex-1">
              <span className="folio">Ward number</span>
              <input className="field mt-1" inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && byNumber()} placeholder="e.g. 112" />
            </label>
            <button className="btn-ink" onClick={byNumber} disabled={!num}>Look up</button>
          </div>
        )}
        {msg && <p className="mt-5 border-l-2 border-sindoor pl-4 text-[16px]">{msg}</p>}
      </div>

      {found && (
        <section className="animate-ink mt-4 border border-ink p-6" aria-live="polite">
          <p className="folio">Your area on each ward map</p>
          <ul className="mt-2">{found.map((c) => <CardLink key={c.key} c={c} />)}</ul>
        </section>
      )}

      <details className="mt-12 border-t border-rule pt-4 text-[16px] text-ink2">
        <summary className="cursor-pointer folio">Why does my area have more than one ward number?</summary>
        <p className="mt-3 max-w-measure">
          Bengaluru's wards have been redrawn more than once: a 198-ward map, then 243 wards, then 225. The city's payment files use different maps in different years, so one street can carry three ward numbers. JanKharch keeps each map separate and shows you all of them, rather than guessing how money on one map moves to another.
        </p>
      </details>
    </>
  );
}

function CardLink({ c }: { c: WardCard }) {
  return (
    <li>
      <Link to={`/w/${encodeURIComponent(c.key)}`} className="grid grid-cols-[1fr_auto] gap-4 border-b border-rule py-3 hover:text-sindoor">
        <span>
          <span className="block text-[19px] leading-tight">{cardName(c)}</span>
          <span className="folio mt-1 block !text-ink3">{c.regime}-ward map{c.ac ? ` · ${c.ac} constituency` : ""}</span>
        </span>
        <span className="num self-center text-[14px]">{c.works ? inr(c.paidRs) : "no records"}</span>
      </Link>
    </li>
  );
}
