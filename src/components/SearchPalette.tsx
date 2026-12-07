import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { search, useDataset, wardName } from "../data/store";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";

interface Hit {
  kind: "Ward" | "Contractor" | "Work" | "Page";
  title: string;
  sub: string;
  to: string;
}

// Mounted only while open: the palette searches the full ledger, which is a
// large download, so it must not load just because the page has a header.
export function SearchPalette() {
  const { paletteOpen } = useApp();
  return paletteOpen ? <PaletteInner /> : null;
}

function PaletteInner() {
  const { paletteOpen, setPaletteOpen } = useApp();
  const ds = useDataset();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (paletteOpen) {
      setQ("");
      setSel(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [paletteOpen]);

  const hits = useMemo<Hit[]>(() => {
    if (!q.trim() || !ds) {
      return [
        { kind: "Page", title: "Latest entries", sub: "The city ledger, newest bill first", to: "/ledger" },
        { kind: "Page", title: "Ward map", sub: "Money paid, ward by ward", to: "/map" },
        { kind: "Page", title: "Find my area", sub: "By neighbourhood, constituency or location", to: "/area" },
        { kind: "Page", title: "Bengaluru in detail", sub: "Interactive analysis of the whole city", to: "/city" },
        { kind: "Page", title: "Sources and method", sub: "Files, hashes, warnings", to: "/data" },
      ];
    }
    const r = search(ds, q, 8);
    return [
      ...r.wards.map((key): Hit => ({ kind: "Ward", title: wardName(ds, key), sub: `${inr(ds.wardStats.get(key)?.paidRs)} paid · ${ds.wardStats.get(key)?.works ?? 0} works`, to: `/ledger?ward=${encodeURIComponent(key)}` })),
      ...r.contractors.slice(0, 4).map((c): Hit => ({ kind: "Contractor", title: c.name, sub: `${inr(c.paidRs)} · ${c.works} works · ${c.wards.size} wards`, to: `/search?q=${encodeURIComponent(c.name)}` })),
      ...r.works.map((w): Hit => ({ kind: "Work", title: w.desc, sub: `${inr(w.paidRs)} · ${wardName(ds, w.ward)}`, to: `/work/${encodeURIComponent(w.id)}` })),
    ];
  }, [q, ds]);

  useEffect(() => setSel(0), [hits.length]);

  if (!paletteOpen) return null;

  const go = (h: Hit) => {
    setPaletteOpen(false);
    navigate(h.to);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-ink/30 px-4 pt-[12vh]" onClick={() => setPaletteOpen(false)} role="dialog" aria-modal="true" aria-label="Search the ledger">
      <div className="animate-ink w-full max-w-xl border border-ink bg-paper" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-ink px-5">
          <span className="folio">Find</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === "Enter" && hits[sel]) go(hits[sel]);
            }}
            placeholder="a ward, contractor, job number or work…"
            className="w-full bg-transparent py-4 text-[19px] outline-none placeholder:italic placeholder:text-ink3"
            aria-label="Search"
          />
          <kbd className="folio hidden sm:block">esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto" role="listbox" aria-label="Results">
          {hits.length === 0 && <li className="px-5 py-8 text-center italic text-ink3">No entry matches “{q}”.</li>}
          {hits.map((h, i) => (
            <li key={`${h.kind}-${h.to}`} role="option" aria-selected={i === sel}>
              <button
                onMouseEnter={() => setSel(i)}
                onClick={() => go(h)}
                className={`grid w-full grid-cols-[86px_1fr] gap-3 border-b border-rule px-5 py-3 text-left ${i === sel ? "bg-leaf" : ""}`}
              >
                <span className={`folio pt-1 ${i === sel ? "!text-sindoor" : ""}`}>{h.kind}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[17px]">{h.title}</span>
                  <span className="num block truncate text-[12px] text-ink3">{h.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="folio px-5 py-2.5">↑↓ to move · enter to open</p>
      </div>
    </div>
  );
}
