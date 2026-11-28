import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Folio, WithData } from "../components/ui";
import { useDataset, wardName, type Dataset } from "../data/store";
import { inr } from "../lib/format";
import { containsPoint } from "../lib/geo";
import { useApp } from "../state/AppState";

type Method = "gps" | "number" | "name";

export default function WardPick() {
  const ds = useDataset();
  return <WithData>{ds && <Body ds={ds} />}</WithData>;
}

function Body({ ds }: { ds: Dataset }) {
  const { setHomeWard } = useApp();
  const navigate = useNavigate();
  const [method, setMethod] = useState<Method>(ds.wards.length ? "gps" : "number");
  const [picked, setPicked] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [num, setNum] = useState("");
  const [name, setName] = useState("");

  const regimes = useMemo(() => [...new Set([...ds.wardStats.keys()].filter((k) => k !== "common").map((k) => k.split(":")[0]))].sort(), [ds]);
  const [regime, setRegime] = useState(ds.mapRegime ?? regimes[0] ?? "198");

  const locate = () => {
    if (!("geolocation" in navigator)) { setMsg("This browser cannot share a location."); return; }
    setBusy(true); setMsg(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        const hit = ds.wards.find((w) => containsPoint(w, coords.longitude, coords.latitude));
        if (hit) { setPicked(hit.key); setMsg(null); }
        else setMsg(`Your position (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}) is not inside any loaded Bengaluru ward boundary.`);
      },
      (err) => { setBusy(false); setMsg(err.code === 1 ? "Location permission was declined. Choose by number or name instead." : "Your location could not be read."); },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const byNumber = () => {
    const key = `${regime}:${parseInt(num, 10)}`;
    if (ds.wardStats.has(key) || ds.wardByKey.has(key)) { setPicked(key); setMsg(null); }
    else setMsg(`No ward ${num} on the ${regime}-ward map in the loaded records.`);
  };

  const named = useMemo(() => {
    const n = name.trim().toLowerCase();
    if (n.length < 2) return [];
    const keys = new Set([...ds.wardByKey.keys(), ...ds.wardStats.keys()]);
    return [...keys].filter((k) => k !== "common" && wardName(ds, k).toLowerCase().includes(n)).slice(0, 12);
  }, [ds, name]);

  const stat = picked ? ds.wardStats.get(picked) : undefined;

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <Folio>Your ward</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Where do you live?</h1>
      <p className="mt-5 max-w-measure text-[19px] text-ink2">The ledger opens on your ward first. Your choice is kept on this device only.</p>

      <div className="rule-double mt-10 flex flex-wrap gap-1 pt-3" role="tablist" aria-label="How to find your ward">
        {([["gps", "Use my location"], ["number", "Ward number"], ["name", "Ward name"]] as [Method, string][]).map(([m, l]) => (
          <button key={m} role="tab" aria-selected={method === m} className="chip" aria-pressed={method === m} onClick={() => { setMethod(m); setMsg(null); }} disabled={m === "gps" && !ds.wards.length}>
            {l}
          </button>
        ))}
      </div>

      <div className="mt-8 min-h-[150px]">
        {method === "gps" && (
          <div>
            <p className="text-[17px] text-ink2">Your browser will ask to share your position once. It is matched against the published ward boundaries on this device and is not sent anywhere.</p>
            <button className="btn-ink mt-6" onClick={locate} disabled={busy}>{busy ? "Reading position…" : "Find my ward"}</button>
          </div>
        )}
        {method === "number" && (
          <div className="flex flex-wrap items-end gap-4">
            <label className="block">
              <span className="folio">Ward map</span>
              <select value={regime} onChange={(e) => setRegime(e.target.value)} className="field mt-1 !w-auto pr-6">
                {regimes.map((r) => <option key={r} value={r}>{r}-ward</option>)}
              </select>
            </label>
            <label className="block flex-1">
              <span className="folio">Ward number</span>
              <input className="field mt-1" inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && byNumber()} placeholder="e.g. 112" />
            </label>
            <button className="btn-ink" onClick={byNumber} disabled={!num}>Look up</button>
          </div>
        )}
        {method === "name" && (
          <div>
            <label className="block">
              <span className="folio">Ward name</span>
              <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Domlur, Hagadur" />
            </label>
            <ul className="mt-3">
              {named.map((k) => (
                <li key={k}>
                  <button onClick={() => setPicked(k)} className={`flex w-full justify-between border-b border-rule py-2.5 text-left text-[17px] hover:text-sindoor ${picked === k ? "text-sindoor" : ""}`}>
                    {wardName(ds, k)} <span className="folio">{k.split(":")[0]}-ward map</span>
                  </button>
                </li>
              ))}
              {name.trim().length >= 2 && named.length === 0 && <li className="py-3 italic text-ink3">No ward name matches. Names come from the boundary file; try the ward number instead.</li>}
            </ul>
          </div>
        )}
        {msg && <p className="mt-5 border-l-2 border-sindoor pl-4 text-[16px]">{msg}</p>}
      </div>

      {picked && (
        <div className="animate-ink mt-6 border border-ink p-6">
          <p className="folio">Found</p>
          <p className="mt-2 text-[30px] leading-tight">{wardName(ds, picked)}</p>
          <p className="num mt-2 text-[14px] text-ink2">{stat ? `${inr(stat.paidRs)} paid across ${stat.works} works in the loaded records` : "No works recorded for this ward in the loaded files."}</p>
          <button className="btn-ink mt-6" onClick={() => { setHomeWard(picked); navigate(`/ledger?scope=mine`); }}>Make this my ward</button>
        </div>
      )}
    </div>
  );
}
