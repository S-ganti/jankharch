import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Folio, SectionHead, WithData } from "../components/ui";
import { WorkRow } from "../components/WorkRow";
import { useDataset, wardName, type Dataset } from "../data/store";
import type { Category, Ward } from "../data/types";
import { readPhotoMeta, strippedCopy, type PhotoMeta } from "../lib/exif";
import { fmtDate } from "../lib/format";
import { containsPoint } from "../lib/geo";
import { useApp } from "../state/AppState";

// Official channels a citizen files on. Kept empty until each link has been
// opened and checked on the government's own site: an unverified link on a
// public page could send complaints, and people, to the wrong place.
export const OFFICIAL_CHANNELS: { label: string; url: string; note: string; checkedOn: string }[] = [];

const ISSUES: { id: string; label: string; cat: Category | null }[] = [
  { id: "drain", label: "Blocked or broken drain", cat: "Drains" },
  { id: "road", label: "Pothole or damaged road", cat: "Roads" },
  { id: "footpath", label: "Broken footpath", cat: "Roads" },
  { id: "light", label: "Streetlight not working", cat: "Lighting" },
  { id: "water", label: "Water leak or pipeline", cat: "Water" },
  { id: "waste", label: "Garbage not cleared", cat: "Waste" },
  { id: "park", label: "Park or playground damage", cat: "Parks" },
  { id: "other", label: "Something else", cat: null },
];

type Where = { lat: number; lon: number; from: "photo" | "device" };

export default function Report() {
  const ds = useDataset();
  return <WithData>{ds && <Body ds={ds} />}</WithData>;
}

function Body({ ds }: { ds: Dataset }) {
  const { showToast } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [meta, setMeta] = useState<PhotoMeta | null>(null);
  const [where, setWhere] = useState<Where | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState<string>("drain");
  const [note, setNote] = useState("");
  const [landmark, setLandmark] = useState("");

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    setFile(f); setMsg(null); setWhere(null);
    setPreview(URL.createObjectURL(f));
    const m = await readPhotoMeta(f);
    setMeta(m);
    if (m.lat != null && m.lon != null) setWhere({ lat: m.lat, lon: m.lon, from: "photo" });
    else setMsg(m.kind === "other"
      ? "This photo format does not expose a location here. Use your current position instead, standing where the photo was taken."
      : m.hasExif ? "The photo carries no GPS position (location was off, or it was shared through a chat app). Use your current position instead." : "The photo has no metadata. Use your current position instead.");
  };

  const locate = () => {
    if (!("geolocation" in navigator)) { setMsg("This browser cannot share a location."); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setBusy(false); setMsg(null); setWhere({ lat: coords.latitude, lon: coords.longitude, from: "device" }); },
      (err) => { setBusy(false); setMsg(err.code === 1 ? "Location permission was declined." : "Your location could not be read."); },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  // Every published boundary that contains the point (ward maps overlap in time).
  const hits: Ward[] = useMemo(() => (where ? ds.wards.filter((w) => containsPoint(w, where.lon, where.lat)) : []), [ds, where]);
  const ac = hits.find((w) => w.ac)?.ac;
  const cat = ISSUES.find((i) => i.id === issue)!.cat;

  const related = useMemo(() => {
    const keys = new Set(hits.map((w) => w.key));
    return ds.works.filter((w) => keys.has(w.ward) && (!cat || w.category === cat)).slice(0, 8);
  }, [ds, hits, cat]);

  const issueLabel = ISSUES.find((i) => i.id === issue)!.label;
  const text = where ? [
    `Complaint: ${issueLabel}`,
    `Location: ${where.lat.toFixed(6)}, ${where.lon.toFixed(6)} (${where.from === "photo" ? "from the photo's GPS" : "from my phone's position"})${landmark ? `, near ${landmark}` : ""}`,
    hits.length ? `Ward: ${hits.map((w) => `${wardName(ds, w.key)} (${w.regime}-ward map)`).join("; ")}` : "Ward: not inside a loaded ward boundary",
    ac ? `Assembly constituency: ${ac}` : "",
    meta?.takenAt ? `Photo taken: ${meta.takenAt} (photo metadata)` : "",
    note ? `\n${note}` : "",
    related.length ? `\nPublic works of this kind recorded in this ward (published BBMP/GBA payment records):` : "",
    ...related.slice(0, 5).map((w) => `- Job ${w.job ?? w.id}: ${w.desc.slice(0, 110)}${w.desc.length > 110 ? "…" : ""}${w.contractor ? ` (contractor ${w.contractor})` : ""}`),
    related.length ? "These are ward-level matches from public records, listed to help locate responsibility; they are not a finding about any contractor." : "",
    "\nPlease inspect and repair. Photo attached.",
  ].filter(Boolean).join("\n") : "";

  const copy = async () => { await navigator.clipboard.writeText(text); showToast("Complaint text copied"); };
  const download = async () => {
    if (!file) return;
    const blob = await strippedCopy(file);
    if (!blob) { showToast("Could not prepare the photo"); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `jankharch-${issue}-${new Date().toISOString().slice(0, 10)}.jpg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <Folio>Report · prototype · nothing leaves this device</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Saw it broken? <em className="text-sindoor">Enter it.</em></h1>
      <p className="mt-5 max-w-measure text-[19px] text-ink2">
        Photograph a blocked drain, a broken road or a dead streetlight. The ledger reads where and when the photo was taken, finds the ward and the public works recorded there, and prepares a complaint for you to file with the city.
      </p>

      <div className="rule-double mt-10 grid gap-12 pt-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-12">
          <section aria-labelledby="s1">
            <SectionHead mark="I" id="s1" title="The photograph" />
            <label className="btn-ink mt-5 cursor-pointer">
              {file ? "Choose another photo" : "Take or choose a photo"}
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
            {preview && <img src={preview} alt="The photo you chose" className="mt-5 max-h-[360px] w-auto border border-rule" />}
            {meta && (
              <dl className="num mt-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
                <div><dt className="folio">Position</dt><dd className="mt-1">{meta.lat != null ? `${meta.lat.toFixed(5)}, ${meta.lon!.toFixed(5)}` : "not in photo"}</dd></div>
                <div><dt className="folio">Taken</dt><dd className="mt-1">{meta.takenAt ?? "not in photo"}</dd></div>
                <div><dt className="folio">Metadata</dt><dd className="mt-1">{meta.hasExif ? "EXIF read" : "none"}</dd></div>
              </dl>
            )}
            {msg && (
              <div className="mt-5 border-l-2 border-sindoor pl-4">
                <p className="text-[16px]">{msg}</p>
                <button className="btn-line mt-3" onClick={locate} disabled={busy}>{busy ? "Reading position…" : "Use my current position"}</button>
              </div>
            )}
          </section>

          {where && (
            <section aria-labelledby="s2" className="animate-ink">
              <SectionHead mark="II" id="s2" title="Where it is" />
              {hits.length ? (
                <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                  {hits.map((w) => (
                    <div key={w.key}>
                      <dt className="folio">{w.regime}-ward map</dt>
                      <dd className="mt-1 text-[22px]"><Link className="link" to={`/ledger?ward=${encodeURIComponent(w.key)}`}>{wardName(ds, w.key)}</Link></dd>
                    </div>
                  ))}
                  <div>
                    <dt className="folio">Assembly constituency</dt>
                    <dd className="mt-1 text-[22px]">{ac ?? <span className="text-[16px] italic text-ink3">not in the loaded boundary files</span>}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-5 text-[17px]">This position ({where.lat.toFixed(4)}, {where.lon.toFixed(4)}) is not inside any loaded Bengaluru ward boundary.</p>
              )}

              <div className="mt-8">
                <p className="folio">What is wrong</p>
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="What is wrong">
                  {ISSUES.map((i) => <button key={i.id} className="chip" aria-pressed={issue === i.id} onClick={() => setIssue(i.id)}>{i.label}</button>)}
                </div>
              </div>
              <label className="mt-6 block">
                <span className="folio">Nearest landmark (optional)</span>
                <input className="field mt-1" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="e.g. opposite the bus stop on 4th Cross" />
              </label>
              <label className="mt-5 block">
                <span className="folio">What you saw (optional)</span>
                <textarea className="field mt-1 min-h-[90px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. drain slab broken for two weeks; water stands after rain" />
              </label>
            </section>
          )}

          {where && hits.length > 0 && (
            <section aria-labelledby="s3">
              <SectionHead mark="III" id="s3" title="Public works recorded here" aside={cat ? `${cat.toLowerCase()} · this ward` : "all kinds · this ward"} />
              <p className="mt-3 max-w-measure text-[15px] italic text-ink3">
                Payment records are published by ward, not by street, so these are works of this kind in the same ward, newest first. One of them may cover this spot; none is confirmed to.
              </p>
              <div className="mt-4">
                {related.length ? related.map((w) => <WorkRow key={w.id} work={w} ds={ds} showWard={false} />)
                  : <p className="py-4 text-ink2">No {cat ? cat.toLowerCase() + " " : ""}works recorded for this ward in the loaded files.</p>}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-[100px] lg:self-start">
          <h2 className="folio border-b border-ink pb-2">IV · The complaint</h2>
          {where ? (
            <>
              <pre className="num mt-4 max-h-[420px] overflow-auto whitespace-pre-wrap border border-rule p-4 text-[12.5px] leading-relaxed">{text}</pre>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-ink" onClick={copy}>Copy text</button>
                <button className="btn-line" onClick={download} disabled={!file}>Save photo (location data removed)</button>
              </div>
              <h3 className="folio mt-8 border-b border-rule pb-1.5">File it with the city</h3>
              {OFFICIAL_CHANNELS.length ? (
                <ul className="mt-3 space-y-3">
                  {OFFICIAL_CHANNELS.map((c) => (
                    <li key={c.url}>
                      <a href={c.url} target="_blank" rel="noreferrer" className="link text-[17px]">{c.label} ↗</a>
                      <p className="text-[14px] text-ink3">{c.note} · link checked {fmtDate(c.checkedOn)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[15px] text-ink2">
                  Paste the text and attach the saved photo in the civic body's own grievance channel (Sahaaya). The ledger does not file on your behalf: the complaint is yours, under your name, so the city must answer you. Verified links to the official channels will appear here.
                </p>
              )}
            </>
          ) : (
            <p className="mt-4 text-[15px] italic text-ink3">Add a photo, or your position, to prepare the complaint.</p>
          )}
          <p className="mt-8 text-[13px] text-ink3">
            Privacy: the photo is read in your browser and is not uploaded. The saved copy is re-drawn without metadata, so it carries no GPS or camera details; the position stays only in the text you choose to send.
          </p>
        </aside>
      </div>
    </div>
  );
}
