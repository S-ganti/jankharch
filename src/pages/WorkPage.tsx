import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Trail } from "../components/Trail";
import { Empty, Folio, SectionHead, WithData } from "../components/ui";
import { WorkRow } from "../components/WorkRow";
import { regimeLabel, sourceOf, useDataset, wardName, wardRegime, type Dataset } from "../data/store";
import { FLAG_TEXT, type Work } from "../data/types";
import { fmtDate, inr, inrFull } from "../lib/format";
import { useApp } from "../state/AppState";

export default function WorkPage() {
  const ds = useDataset();
  return <WithData>{ds && <Body ds={ds} />}</WithData>;
}

function Body({ ds }: { ds: Dataset }) {
  const { id = "" } = useParams();
  const w = ds.byId.get(decodeURIComponent(id));
  if (!w) {
    return (
      <div className="mx-auto max-w-page px-5 py-16 sm:px-8">
        <Empty title="No entry with this reference.">It may belong to a release that is no longer loaded. <Link to="/ledger" className="link">Back to the ledger</Link></Empty>
      </div>
    );
  }
  return <Entry ds={ds} w={w} />;
}

function Entry({ ds, w }: { ds: Dataset; w: Work }) {
  const navigate = useNavigate();
  const { saved, toggleSaved, showToast } = useApp();
  const isSaved = saved.includes(w.id);
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); showToast("Link to this entry copied"); }
    catch { showToast(window.location.href); }
  };

  const srcIdx = [...new Set(w.bills.map((b) => b.src[0]))];
  const sameContractor = w.contractor ? ds.works.filter((o) => o.contractor === w.contractor && o.id !== w.id).slice(0, 5) : [];
  const sameWard = ds.works.filter((o) => o.ward === w.ward && o.id !== w.id).slice(0, 5);
  const pct = w.sanctionedRs ? Math.round((w.paidRs / w.sanctionedRs) * 100) : null;

  const facts: [string, ReactNode][] = [
    ["Ward", w.ward === "common" ? (w.office ? `City-wide · office code ${w.office}` : "City-wide / office code") : <Link to={`/ledger?ward=${encodeURIComponent(w.ward)}`} className="link">{wardName(ds, w.ward)}</Link>],
    ["Ward map", regimeLabel(wardRegime(w.ward))],
    ["Financial year", `FY ${w.fy}`],
    ["Job number", w.job ? <span className="num text-[15px]">{w.job}</span> : "not published"],
    ["Work order", w.wo ? <span className="num text-[15px]">{w.wo}</span> : "not published"],
    ["Contractor", w.contractor ? <Link to={`/search?q=${encodeURIComponent(w.contractor)}`} className="link">{w.contractor}</Link> : "not published"],
    ["Sector", `${w.category} (by keywords)`],
    ["Bills", `${w.bills.length}, ${fmtDate(w.firstDate)} → ${fmtDate(w.lastDate)}`],
  ];

  return (
    <article className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <nav className="flex items-center justify-between" aria-label="Entry actions">
        <button onClick={() => navigate(-1)} className="folio hover:!text-ink">← Back</button>
        <div className="flex gap-1">
          <button onClick={() => toggleSaved(w.id)} aria-pressed={isSaved} className={`chip ${isSaved ? "!text-sindoor" : ""}`}>{isSaved ? "Kept" : "Keep"}</button>
          <button onClick={share} className="chip">Copy link</button>
        </div>
      </nav>

      <header className="mt-8 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div>
          <Folio>Entry · FY {w.fy} · {w.category}</Folio>
          <h1 className="mt-4 text-[34px] font-normal leading-[1.08] tracking-[-0.015em] sm:text-[48px]">{w.desc}</h1>
        </div>
        <div className="border-l-2 border-sindoor pl-6 lg:mt-8">
          <p className="folio">Paid, as recorded</p>
          <p className="num mt-2 text-[40px] leading-none tracking-[-0.02em]">{inr(w.paidRs)}</p>
          <p className="num mt-2 text-[13px] text-ink3">{inrFull(w.paidRs)}</p>
          {w.sanctionedRs != null && (
            <div className="mt-5">
              <p className="folio">Of a work order of {inr(w.sanctionedRs)}</p>
              <div className="mt-2 h-[3px] w-full bg-rule" role="img" aria-label={`${pct}% of the work-order amount paid`}>
                <div className={`h-full ${pct != null && pct > 100 ? "bg-sindoor" : "bg-ink"}`} style={{ width: `${Math.min(100, pct ?? 0)}%` }} />
              </div>
              <p className={`num mt-1.5 text-[13px] ${pct != null && pct > 100 ? "text-sindoor" : "text-ink3"}`}>{pct}%</p>
            </div>
          )}
        </div>
      </header>

      <dl className="rule-double mt-10 grid gap-x-8 gap-y-5 pt-6 sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="folio">{k}</dt>
            <dd className="mt-1 text-[17px]">{v}</dd>
          </div>
        ))}
      </dl>

      {w.flags.length > 0 && (
        <section className="mt-12 border border-sindoor p-6" aria-labelledby="checks">
          <h2 id="checks" className="folio !text-sindoor">⚑ Raised for checking</h2>
          <ul className="mt-4 space-y-4">
            {w.flags.map((f) => (
              <li key={f}>
                <p className="text-[19px]">{FLAG_TEXT[f].title}</p>
                <p className="mt-1 text-[16px] text-ink2">{FLAG_TEXT[f].body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-16 grid gap-14 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="trail">
          <SectionHead mark="I" id="trail" title="Money trail" aside="ten stages · what is on record" />
          <div className="mt-2"><Trail work={w} ds={ds} /></div>
        </section>

        <aside className="space-y-10">
          <section aria-labelledby="src">
            <h2 id="src" className="folio border-b border-ink pb-2">Source of this entry</h2>
            {srcIdx.map((i) => {
              const s = sourceOf(ds, i);
              if (!s) return null;
              const lines = w.bills.filter((b) => b.src[0] === i).map((b) => b.src[1]);
              return (
                <div key={i} className="mt-4 space-y-1.5 text-[15px]">
                  <p>{s.title}</p>
                  <p className="text-ink2">{s.publisher}</p>
                  <p className="num break-all text-[12px] text-ink3">{s.file}</p>
                  <p className="num text-[12px] text-ink3">line{lines.length > 1 ? "s" : ""} {lines.join(", ")}</p>
                  <p className="num break-all text-[11px] text-ink3" title="SHA-256 of the file as compiled">sha256 {s.sha256.slice(0, 16)}…</p>
                  <p className="text-ink3">{s.license} · retrieved {fmtDate(s.retrievedAt)}</p>
                  <a href={s.url} target="_blank" rel="noreferrer" className="link inline-block">Open the published dataset ↗</a>
                </div>
              );
            })}
            <p className="mt-5 text-[14px] italic text-ink3">To verify: download the file above, check its SHA-256, and read the listed lines.</p>
          </section>
        </aside>
      </div>

      {sameContractor.length > 0 && (
        <section className="mt-20" aria-labelledby="same-c">
          <SectionHead mark="II" id="same-c" title={<>Other works by <em>{w.contractor}</em></>} aside={<Link to={`/search?q=${encodeURIComponent(w.contractor!)}`} className="link">all →</Link>} />
          <div className="mt-4">{sameContractor.map((o) => <WorkRow key={o.id} work={o} ds={ds} />)}</div>
        </section>
      )}
      {sameWard.length > 0 && (
        <section className="mt-16" aria-labelledby="same-w">
          <SectionHead mark="III" id="same-w" title={<>Elsewhere in {w.ward === "common" ? "city-wide works" : wardName(ds, w.ward)}</>} aside={<Link to={`/ledger?ward=${encodeURIComponent(w.ward)}`} className="link">ward ledger →</Link>} />
          <div className="mt-4">{sameWard.map((o) => <WorkRow key={o.id} work={o} ds={ds} showWard={false} />)}</div>
        </section>
      )}
    </article>
  );
}
