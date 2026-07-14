import { useMemo, useState } from "react";
import { Icon } from "../components/icons";
import { Button, Pill, ProgressBar } from "../components/ui";
import {
  CATEGORIES, CATEGORY_META, CITY_STATS, DEPARTMENTS, PROJECTS,
} from "../data/mock";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

type Tab = "overview" | "uploads" | "review" | "departments";

interface QueueItem {
  id: string;
  doc: string;
  project: string;
  dept: string;
  confidence: number;
  extract: string;
  state: "pending" | "approved" | "rejected";
}

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: "Q-401",
    doc: "Work Order — WhiteTopping Pkg 3.pdf",
    project: "White-Topping Works — Phase 3 — Marathahalli",
    dept: "BBMP",
    confidence: 96,
    extract: "Work order value ₹14.2 Cr · 12-month window · contractor NCC Limited · milestone schedule parsed (4 milestones).",
    state: "pending",
  },
  {
    id: "Q-402",
    doc: "RA Bill 2 — SWD Mahadevapura.pdf",
    project: "Storm Water Drain Remodelling — Outer Ring",
    dept: "BBMP",
    confidence: 88,
    extract: "Payment tranche #2 of ₹2.9 Cr certified on measured progress of 41%. Deviation from schedule: +18 days.",
    state: "pending",
  },
  {
    id: "Q-403",
    doc: "Tender Notice — Namma Clinic HSR.pdf",
    project: "Namma Clinic Fit-Out — HSR Layout",
    dept: "H&FW",
    confidence: 72,
    extract: "Estimate ₹1.6 Cr · EMD ₹1.6 L · single bid received — flagged for manual review (low competition).",
    state: "pending",
  },
  {
    id: "Q-404",
    doc: "Completion Cert — LED Ward 27.pdf",
    project: "LED Street Light Conversion — Banaswadi",
    dept: "BESCOM",
    confidence: 93,
    extract: "3,240 fixtures installed and verified. Final bill ₹4.1 Cr vs sanctioned ₹4.4 Cr (−6.8%).",
    state: "pending",
  },
];

export default function Admin() {
  const { showToast } = useApp();
  const [tab, setTab] = useState<Tab>("overview");
  const [queue, setQueue] = useState(INITIAL_QUEUE);
  const [dragOver, setDragOver] = useState(false);
  const [uploads, setUploads] = useState<{ name: string; pct: number }[]>([]);

  const setState = (id: string, state: QueueItem["state"]) => {
    setQueue((q) => q.map((item) => (item.id === id ? { ...item, state } : item)));
    showToast(state === "approved" ? "Parsed data published to the feed" : "Sent back for re-processing");
  };

  const simulateUpload = () => {
    const name = `Scan_${Math.floor(Math.random() * 9000 + 1000)}.pdf`;
    setUploads((u) => [...u, { name, pct: 0 }]);
    const tick = () =>
      setUploads((u) =>
        u.map((f) =>
          f.name === name ? { ...f, pct: Math.min(100, f.pct + Math.random() * 22) } : f,
        ),
      );
    const iv = setInterval(() => {
      tick();
      setUploads((u) => {
        if (u.find((f) => f.name === name && f.pct >= 100)) {
          clearInterval(iv);
          showToast("Document queued for AI parsing");
        }
        return u;
      });
    }, 300);
  };

  const catSpend = useMemo(() => {
    const rows = CATEGORIES.map((c) => ({
      cat: c,
      cr: Math.round(PROJECTS.filter((p) => p.category === c).reduce((s, p) => s + p.budgetL, 0) / 100),
    })).sort((a, b) => b.cr - a.cr);
    const max = rows[0]?.cr ?? 1;
    return { rows, max };
  }, []);

  const monthly = useMemo(() => {
    // Aggregate payment events by month for the last 12 months
    const buckets = new Map<string, number>();
    for (const p of PROJECTS)
      for (const e of p.timeline)
        if (e.done && e.stage === "Payments" && e.amountL)
          buckets.set(e.date.slice(0, 7), (buckets.get(e.date.slice(0, 7)) ?? 0) + e.amountL);
    const keys = [...buckets.keys()].sort().slice(-12);
    const vals = keys.map((k) => buckets.get(k)!);
    const max = Math.max(...vals, 1);
    return { keys, vals, max };
  }, []);

  const TABS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Analytics" },
    { id: "uploads", label: "Upload documents" },
    { id: "review", label: `Review queue (${queue.filter((q) => q.state === "pending").length})` },
    { id: "departments", label: "Departments" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label-caps">Admin console</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white sm:text-3xl">
            Data operations
          </h1>
        </div>
        <Pill tone="blue">
          <Icon name="shield" size={12} /> Signed in as Data Steward
        </Pill>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-ink-100 pb-px dark:border-ink-800 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-t-xl border-b-2 px-4 py-2.5 text-[14px] font-semibold transition-colors ${
              tab === t.id
                ? "border-royal-600 text-royal-700 dark:text-royal-300"
                : "border-transparent text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ---------------- Analytics ---------------- */}
      {tab === "overview" && (
        <div className="mt-6 space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 stagger">
            {[
              { t: "Money tracked", v: `₹${CITY_STATS.totalCr.toLocaleString("en-IN")} Cr`, icon: "wallet" as const, tone: "text-royal-600 bg-royal-50 dark:bg-royal-950/60 dark:text-royal-400" },
              { t: "Released to date", v: `₹${CITY_STATS.spentCr.toLocaleString("en-IN")} Cr`, icon: "trendingUp" as const, tone: "text-civic-600 bg-civic-50 dark:bg-civic-950/60 dark:text-civic-400" },
              { t: "Delayed projects", v: String(CITY_STATS.delayed), icon: "clock" as const, tone: "text-red-600 bg-red-50 dark:bg-red-950/50 dark:text-red-400" },
              { t: "Risk flags open", v: String(CITY_STATS.flagged), icon: "alert" as const, tone: "text-saffron-600 bg-saffron-50 dark:bg-saffron-900/30 dark:text-saffron-400" },
            ].map((s) => (
              <div key={s.t} className="card p-5">
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${s.tone}`}>
                  <Icon name={s.icon} size={18} />
                </span>
                <p className="mt-3 text-[24px] font-extrabold tracking-tight text-ink-900 dark:text-white tabular-nums">{s.v}</p>
                <p className="text-[12.5px] text-ink-400">{s.t}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Spend by category */}
            <section className="card p-6" aria-labelledby="cat-h">
              <h2 id="cat-h" className="text-[15px] font-bold text-ink-900 dark:text-white">Sanctioned budget by category</h2>
              <ul className="mt-5 space-y-3.5">
                {catSpend.rows.map((r) => (
                  <li key={r.cat}>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-ink-600 dark:text-ink-300">{r.cat}</span>
                      <span className="font-bold text-ink-900 dark:text-white tabular-nums">₹{r.cr.toLocaleString("en-IN")} Cr</span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                      <div
                        className="h-full rounded-full transition-[width] duration-1000"
                        style={{ width: `${(r.cr / catSpend.max) * 100}%`, backgroundColor: CATEGORY_META[r.cat].mapColor }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Monthly releases */}
            <section className="card p-6" aria-labelledby="mo-h">
              <h2 id="mo-h" className="text-[15px] font-bold text-ink-900 dark:text-white">Payments released · last 12 months</h2>
              <div className="mt-6 flex h-48 items-end gap-2">
                {monthly.vals.map((v, i) => (
                  <div key={monthly.keys[i]} className="group relative flex-1">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-royal-600 to-royal-400 transition-all duration-500 hover:from-civic-600 hover:to-civic-400"
                      style={{ height: `${Math.max(6, (v / monthly.max) * 176)}px` }}
                    />
                    <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink-900 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 dark:bg-white dark:text-ink-900">
                      {inr(v)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[10.5px] font-medium text-ink-400">
                <span>{monthly.keys[0]}</span>
                <span>{monthly.keys[monthly.keys.length - 1]}</span>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ---------------- Uploads ---------------- */}
      {tab === "uploads" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr] animate-fade-in">
          <section
            aria-label="Upload documents"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); simulateUpload(); }}
            className={`card flex flex-col items-center justify-center border-2 border-dashed p-12 text-center transition-all ${
              dragOver ? "!border-royal-500 bg-royal-50/60 dark:bg-royal-950/40" : "!border-ink-200 dark:!border-ink-700"
            }`}
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-royal-50 text-royal-600 dark:bg-royal-950/60 dark:text-royal-400">
              <Icon name="upload" size={28} />
            </span>
            <h2 className="mt-5 text-[18px] font-bold text-ink-900 dark:text-white">Drop government documents here</h2>
            <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-ink-500 dark:text-ink-400">
              Tender notices, work orders, RA bills, completion certificates — PDF, XLSX or scanned images. Our pipeline
              OCRs, parses and links them to the right project automatically.
            </p>
            <Button className="mt-6" icon="upload" onClick={simulateUpload}>
              Choose files
            </Button>
          </section>

          <section className="card p-6" aria-label="Upload progress">
            <h2 className="text-[15px] font-bold text-ink-900 dark:text-white">Processing pipeline</h2>
            {uploads.length === 0 ? (
              <p className="mt-4 text-[13.5px] text-ink-400">No uploads this session. Files appear here with live parsing progress.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {uploads.map((f) => (
                  <li key={f.name}>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="flex items-center gap-2 font-medium text-ink-700 dark:text-ink-200">
                        <Icon name="file" size={14} className="text-ink-400" /> {f.name}
                      </span>
                      <span className={`font-semibold tabular-nums ${f.pct >= 100 ? "text-civic-600 dark:text-civic-400" : "text-ink-400"}`}>
                        {f.pct >= 100 ? "Parsed ✓" : `${Math.round(f.pct)}%`}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar pct={f.pct} tone={f.pct >= 100 ? "green" : "blue"} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 rounded-xl bg-ink-50 p-4 text-[12.5px] leading-relaxed text-ink-500 dark:bg-ink-800/60 dark:text-ink-400">
              <p className="font-semibold text-ink-700 dark:text-ink-200">Pipeline stages</p>
              OCR → entity extraction → project matching → AI summary → human review. Nothing goes public without a steward's approval.
            </div>
          </section>
        </div>
      )}

      {/* ---------------- Review queue ---------------- */}
      {tab === "review" && (
        <div className="mt-6 space-y-4 animate-fade-in">
          {queue.map((item) => (
            <section
              key={item.id}
              aria-label={`Review ${item.doc}`}
              className={`card p-5 transition-all sm:p-6 ${
                item.state === "approved" ? "border-civic-300 bg-civic-50/40 dark:border-civic-800 dark:bg-civic-950/20"
                : item.state === "rejected" ? "opacity-55"
                : ""
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="grey">{item.id}</Pill>
                    <Pill tone="blue">{item.dept}</Pill>
                    <Pill tone={item.confidence >= 90 ? "green" : item.confidence >= 80 ? "gold" : "red"}>
                      {item.confidence}% confidence
                    </Pill>
                    {item.state !== "pending" && (
                      <Pill tone={item.state === "approved" ? "green" : "red"}>
                        {item.state === "approved" ? "Published" : "Rejected"}
                      </Pill>
                    )}
                  </div>
                  <h2 className="mt-2.5 flex items-center gap-2 text-[15.5px] font-bold text-ink-900 dark:text-white">
                    <Icon name="file" size={16} className="text-ink-400" /> {item.doc}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-ink-500 dark:text-ink-400">Matched to: {item.project}</p>
                  <div className="mt-3 rounded-xl border border-royal-100 bg-royal-50/60 p-3.5 dark:border-royal-900/50 dark:bg-royal-950/30">
                    <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-royal-600 dark:text-royal-400">
                      <Icon name="sparkles" size={11} /> AI-extracted data
                    </p>
                    <p className="text-[13.5px] leading-relaxed text-ink-700 dark:text-ink-300">{item.extract}</p>
                  </div>
                </div>
                {item.state === "pending" && (
                  <div className="flex shrink-0 gap-2 sm:flex-col">
                    <Button variant="green" icon="check" onClick={() => setState(item.id, "approved")}>
                      Approve
                    </Button>
                    <Button variant="secondary" icon="x" onClick={() => setState(item.id, "rejected")}>
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* ---------------- Departments ---------------- */}
      {tab === "departments" && (
        <div className="mt-6 animate-fade-in">
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-ink-100 text-[11.5px] font-semibold uppercase tracking-wider text-ink-400 dark:border-ink-800">
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Projects</th>
                  <th className="px-5 py-3.5">Budget tracked</th>
                  <th className="px-5 py-3.5">Delayed</th>
                  <th className="px-5 py-3.5">Risk flags</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {DEPARTMENTS.map((d) => {
                  const projs = PROJECTS.filter((p) => p.deptShort === d.short);
                  const cr = Math.round(projs.reduce((s, p) => s + p.budgetL, 0) / 100);
                  const delayed = projs.filter((p) => p.delayed).length;
                  const flags = projs.reduce((s, p) => s + p.riskFlags.length, 0);
                  return (
                    <tr key={d.short} className="border-b border-ink-50 transition-colors last:border-0 hover:bg-ink-50/60 dark:border-ink-800/60 dark:hover:bg-ink-800/40">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg text-white" style={{ backgroundColor: d.color }}>
                            <Icon name="landmark" size={15} />
                          </span>
                          <div>
                            <p className="text-[14px] font-bold text-ink-900 dark:text-white">{d.short}</p>
                            <p className="max-w-[220px] truncate text-[11.5px] text-ink-400">{d.full}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[14px] font-semibold text-ink-700 dark:text-ink-200 tabular-nums">{projs.length}</td>
                      <td className="px-5 py-4 text-[14px] font-semibold text-ink-700 dark:text-ink-200 tabular-nums">₹{cr.toLocaleString("en-IN")} Cr</td>
                      <td className="px-5 py-4">
                        <span className={`text-[14px] font-semibold tabular-nums ${delayed ? "text-red-600 dark:text-red-400" : "text-ink-400"}`}>{delayed}</span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`text-[14px] font-semibold tabular-nums ${flags ? "text-saffron-600 dark:text-saffron-400" : "text-ink-400"}`}>{flags}</span>
                      </td>
                      <td className="px-5 py-4">
                        <Pill tone={delayed === 0 ? "green" : delayed <= 2 ? "gold" : "red"}>
                          {delayed === 0 ? "Healthy" : delayed <= 2 ? "Watch" : "Attention"}
                        </Pill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[12.5px] text-ink-400">
            Department onboarding, API keys and data-sharing agreements are managed by the JanKharch partnerships team.
          </p>
        </div>
      )}
    </div>
  );
}
