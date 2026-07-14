import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AREAS, CONTRACTORS, DEPARTMENTS, PROJECTS } from "../data/mock";
import { inr } from "../lib/format";
import { useApp } from "../state/AppState";
import { Icon, type IconName } from "./icons";

interface Hit {
  kind: "Project" | "Department" | "Contractor" | "Ward" | "Action";
  icon: IconName;
  title: string;
  sub: string;
  to: string;
}

export function SearchPalette() {
  const { paletteOpen, setPaletteOpen } = useApp();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (paletteOpen) {
      setQ("");
      setSel(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [paletteOpen]);

  const hits = useMemo<Hit[]>(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) {
      return [
        { kind: "Action", icon: "compass", title: "Browse the spending feed", sub: "All projects near you", to: "/feed" },
        { kind: "Action", icon: "layers", title: "Open the city map", sub: "Explore projects spatially", to: "/map" },
        { kind: "Action", icon: "bell", title: "Manage alerts", sub: "Tenders, payments, delays", to: "/notifications" },
        ...PROJECTS.slice(0, 4).map((p): Hit => ({
          kind: "Project", icon: "file", title: p.name, sub: `${inr(p.budgetL)} · ${p.area} · ${p.status}`, to: `/project/${p.id}`,
        })),
      ];
    }
    const out: Hit[] = [];
    for (const p of PROJECTS) {
      if (out.length >= 7) break;
      const hay = `${p.name} ${p.area} ${p.deptShort} ${p.tenderNo} ${p.category} ward ${p.ward}`.toLowerCase();
      if (hay.includes(needle))
        out.push({ kind: "Project", icon: "file", title: p.name, sub: `${inr(p.budgetL)} · ${p.area} · ${p.status}`, to: `/project/${p.id}` });
    }
    for (const d of DEPARTMENTS)
      if (out.length < 10 && `${d.short} ${d.full}`.toLowerCase().includes(needle))
        out.push({ kind: "Department", icon: "landmark", title: d.full, sub: `${PROJECTS.filter((p) => p.deptShort === d.short).length} live projects`, to: `/search?q=${encodeURIComponent(d.short)}` });
    for (const c of CONTRACTORS)
      if (out.length < 12 && c.name.toLowerCase().includes(needle))
        out.push({ kind: "Contractor", icon: "building", title: c.name, sub: `${c.activeProjects} active · ${c.onTimePct}% on-time`, to: `/search?q=${encodeURIComponent(c.name)}` });
    for (const a of AREAS)
      if (out.length < 14 && (`ward ${a.ward}`.includes(needle) || a.name.toLowerCase().includes(needle)))
        out.push({ kind: "Ward", icon: "mapPin", title: `${a.name} — Ward ${a.ward}`, sub: `${PROJECTS.filter((p) => p.ward === a.ward).length} projects · ${a.zone} zone`, to: `/search?q=${encodeURIComponent(a.name)}` });
    return out;
  }, [q]);

  useEffect(() => setSel(0), [hits.length]);

  if (!paletteOpen) return null;

  const go = (h: Hit) => {
    setPaletteOpen(false);
    navigate(h.to);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-ink-950/40 px-4 pt-[12vh] backdrop-blur-sm animate-fade-in"
      onClick={() => setPaletteOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-pop dark:bg-ink-900 animate-scale-in border border-ink-100 dark:border-ink-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-ink-100 px-4 dark:border-ink-800">
          <Icon name="search" size={18} className="text-ink-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === "Enter" && hits[sel]) go(hits[sel]);
            }}
            placeholder="Search projects, wards, contractors, tender numbers…"
            className="w-full bg-transparent py-4 text-[15px] text-ink-900 outline-none placeholder:text-ink-400 dark:text-white"
            aria-label="Search"
          />
          <kbd className="hidden rounded-md border border-ink-200 px-1.5 py-0.5 text-[11px] font-medium text-ink-400 dark:border-ink-700 sm:block">
            esc
          </kbd>
        </div>
        <ul className="max-h-[46vh] overflow-y-auto p-2" role="listbox">
          {hits.length === 0 && (
            <li className="px-4 py-8 text-center text-[14px] text-ink-400">
              No results for “{q}”. Try a ward number, area, or department.
            </li>
          )}
          {hits.map((h, i) => (
            <li key={`${h.kind}-${h.title}`} role="option" aria-selected={i === sel}>
              <button
                onMouseEnter={() => setSel(i)}
                onClick={() => go(h)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  i === sel ? "bg-royal-50 dark:bg-royal-950/50" : ""
                }`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  i === sel ? "bg-royal-600 text-white" : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"
                }`}>
                  <Icon name={h.icon} size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-ink-900 dark:text-white">{h.title}</span>
                  <span className="block truncate text-[12px] text-ink-500 dark:text-ink-400">{h.sub}</span>
                </span>
                <span className="shrink-0 rounded-md bg-ink-100 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-400 dark:bg-ink-800 dark:text-ink-500">
                  {h.kind}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-4 border-t border-ink-100 px-4 py-2.5 text-[11.5px] text-ink-400 dark:border-ink-800 dark:text-ink-500">
          <span><kbd className="font-semibold">↑↓</kbd> navigate</span>
          <span><kbd className="font-semibold">↵</kbd> open</span>
          <span className="ml-auto">JanKharch universal search</span>
        </div>
      </div>
    </div>
  );
}
