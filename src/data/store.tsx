import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { mapEra } from "./types";
import type { AreasFile, Category, CityFile, JobEvidence, MapWard, Meta, Source, Summary, Ward, WardCard, Work } from "./types";

export interface WardStat {
  key: string;
  paidRs: number;
  works: number;
  bills: number;
  lastDate?: string;
  flagged: number;
  byCategory: Partial<Record<Category, number>>;
  contractors: Map<string, number>;
}

export interface ContractorStat {
  name: string;
  paidRs: number;
  works: number;
  wards: Set<string>;
  lastDate?: string;
}

export interface Dataset {
  meta: Meta;
  works: Work[];
  wards: Ward[];
  byId: Map<string, Work>;
  wardByKey: Map<string, Ward>;
  wardStats: Map<string, WardStat>;
  contractors: Map<string, ContractorStat>;
  /** regime with boundaries that carries the most money; used for the map */
  mapRegime: string | null;
}

type State =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; message: string }
  | ({ status: "ready" } & Dataset);



async function getJSON<T>(name: string): Promise<T | null> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`, { cache: "no-cache" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  // Vite's dev server answers unknown paths with index.html; treat that as missing.
  if (type.includes("text/html")) return null;
  return (await res.json()) as T;
}

function index(meta: Meta, works: Work[], wards: Ward[]): Dataset {
  const byId = new Map(works.map((w) => [w.id, w]));
  const wardByKey = new Map(wards.map((w) => [w.key, w]));
  const wardStats = new Map<string, WardStat>();
  const contractors = new Map<string, ContractorStat>();

  for (const w of works) {
    let s = wardStats.get(w.ward);
    if (!s) {
      s = { key: w.ward, paidRs: 0, works: 0, bills: 0, flagged: 0, byCategory: {}, contractors: new Map() };
      wardStats.set(w.ward, s);
    }
    s.paidRs += w.paidRs;
    s.works += 1;
    s.bills += w.bills.length;
    if (w.flags.length) s.flagged += 1;
    s.byCategory[w.category] = (s.byCategory[w.category] ?? 0) + w.paidRs;
    if (w.lastDate && (!s.lastDate || w.lastDate > s.lastDate)) s.lastDate = w.lastDate;
    if (w.contractor) {
      s.contractors.set(w.contractor, (s.contractors.get(w.contractor) ?? 0) + w.paidRs);
      let c = contractors.get(w.contractor);
      if (!c) {
        c = { name: w.contractor, paidRs: 0, works: 0, wards: new Set() };
        contractors.set(w.contractor, c);
      }
      c.paidRs += w.paidRs;
      c.works += 1;
      c.wards.add(w.ward);
      if (w.lastDate && (!c.lastDate || w.lastDate > c.lastDate)) c.lastDate = w.lastDate;
    }
  }

  const regimes = [...new Set(wards.map((w) => w.regime))];
  let mapRegime: string | null = null;
  let best = -1;
  for (const r of regimes) {
    const money = works.filter((w) => w.ward.startsWith(`${r}:`)).reduce((t, w) => t + w.paidRs, 0);
    if (money > best) { best = money; mapRegime = r; }
  }

  return { meta, works, wards, byId, wardByKey, wardStats, contractors, mapRegime };
}

// Three loads, smallest first. The front page and ward report cards need only
// meta + summary (a few KB). The full ledger (several MB) and the ward cards
// load the first time a page asks for them.
export type Brief = { meta: Meta; summary: Summary };
type Loadable<T> = { status: "loading" } | { status: "empty" } | { status: "error"; message: string } | ({ status: "ready" } & T);

type Store = {
  brief: Loadable<Brief>;
  full: State;
  cards: Loadable<{ cards: Record<string, WardCard> }>;
  bounds: Loadable<{ wards: Ward[] }>;
  wantFull: () => void;
  wantCards: () => void;
  wantBounds: () => void;
};

const StoreCtx = createContext<Store | null>(null);
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function DataProvider({ children }: { children: ReactNode }) {
  const [brief, setBrief] = useState<Loadable<Brief>>({ status: "loading" });
  const [state, setState] = useState<State>({ status: "loading" });
  const [cards, setCards] = useState<Loadable<{ cards: Record<string, WardCard> }>>({ status: "loading" });
  const [bounds, setBounds] = useState<Loadable<{ wards: Ward[] }>>({ status: "loading" });
  const started = useRef({ full: false, cards: false, bounds: false });

  useEffect(() => {
    (async () => {
      try {
        const [meta, summary] = await Promise.all([getJSON<Meta>("meta.json"), getJSON<Summary>("summary.json")]);
        if (!meta || !summary) { setBrief({ status: "empty" }); setState({ status: "empty" }); setCards({ status: "empty" }); return; }
        setBrief({ status: "ready", meta, summary });
      } catch (e) {
        setBrief({ status: "error", message: errMsg(e) });
      }
    })();
  }, []);

  const wantFull = useCallback(() => {
    if (started.current.full) return;
    started.current.full = true;
    (async () => {
      try {
        const meta = await getJSON<Meta>("meta.json");
        if (!meta) { setState({ status: "empty" }); return; }
        const [works, wards] = await Promise.all([getJSON<Work[]>("works.json"), getJSON<Ward[]>("wards.json")]);
        if (!works?.length) { setState({ status: "empty" }); return; }
        setState({ status: "ready", ...index(meta, works, wards ?? []) });
      } catch (e) {
        setState({ status: "error", message: errMsg(e) });
      }
    })();
  }, []);

  const wantCards = useCallback(() => {
    if (started.current.cards) return;
    started.current.cards = true;
    (async () => {
      try {
        const c = await getJSON<Record<string, WardCard>>("ward-cards.json");
        setCards(c ? { status: "ready", cards: c } : { status: "empty" });
      } catch (e) {
        setCards({ status: "error", message: errMsg(e) });
      }
    })();
  }, []);

  const wantBounds = useCallback(() => {
    if (started.current.bounds) return;
    started.current.bounds = true;
    (async () => {
      try {
        const w = await getJSON<Ward[]>("wards.json");
        setBounds(w?.length ? { status: "ready", wards: w } : { status: "empty" });
      } catch (e) {
        setBounds({ status: "error", message: errMsg(e) });
      }
    })();
  }, []);

  const value = useMemo(() => ({ brief, full: state, cards, bounds, wantFull, wantCards, wantBounds }), [brief, state, cards, bounds, wantFull, wantCards, wantBounds]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

function useStore(): Store {
  const s = useContext(StoreCtx);
  if (!s) throw new Error("DataProvider missing");
  return s;
}

/** The full ledger. Calling this starts the (large) download. */
export function useData(): State {
  const s = useStore();
  useEffect(() => s.wantFull(), [s]);
  return s.full;
}

/** meta + summary only: cheap, loaded at start. */
export function useBrief(): Loadable<Brief> {
  return useStore().brief;
}

/** Ward report cards; starts their download on first use. */
export function useWardCards(): Loadable<{ cards: Record<string, WardCard> }> {
  const s = useStore();
  useEffect(() => s.wantCards(), [s]);
  return s.cards;
}

/** Ward boundaries only (~120 KB compressed); starts their download on first use. */
export function useBounds(): Loadable<{ wards: Ward[] }> {
  const s = useStore();
  useEffect(() => s.wantBounds(), [s]);
  return s.bounds;
}

/** Card label: "Ward 60 · Gayithri Nagar", or the map when the boundary file has no name. */
export function cardName(c: Pick<WardCard, "no" | "name" | "regime">): string {
  return c.name && c.name !== `Ward ${c.no}` ? `${c.name} (ward ${c.no}, ${mapEra(c.regime)})` : `Ward ${c.no}, ${mapEra(c.regime)}`;
}

// ---------------------------------------------------------------- helpers

export function regimeLabel(regime: string): string {
  if (regime === "common") return "city-wide file";
  if (/^\d+$/.test(regime)) return `${regime}-ward map`;
  return "ward map unknown";
}

/** "Ward 112 · Domlur" — falls back to the number when no boundary file names it. */
export function wardName(ds: Dataset, key: string): string {
  if (key === "common") return "City-wide";
  const ward = ds.wardByKey.get(key);
  const [regime, no] = key.split(":");
  // Ward numbers repeat across the 198/225/243 maps; a real name tells them apart,
  // otherwise say which map the number belongs to.
  const named = ward && ward.name !== `Ward ${no}` ? ward.name : undefined;
  return named ? `${named} (ward ${no}, ${mapEra(regime)})` : `Ward ${no}, ${mapEra(regime)}`;
}

export function wardRegime(key: string): string {
  return key === "common" ? "common" : key.split(":")[0];
}

export function sourceOf(ds: Dataset, idx: number): Source | undefined {
  return ds.meta.sources[idx];
}

export function search(ds: Dataset, q: string, limit = 30) {
  const needle = q.trim().toLowerCase();
  if (!needle) return { wards: [], contractors: [], works: [] as Work[] };
  const wardNo = needle.match(/^(?:ward\s*)?(\d{1,3})$/)?.[1];

  const wards = [...ds.wardStats.keys()]
    .filter((key) => key !== "common")
    .filter((key) => {
      if (wardNo) return key.split(":")[1] === wardNo;
      return wardName(ds, key).toLowerCase().includes(needle);
    })
    .slice(0, 8);

  const contractors = [...ds.contractors.values()]
    .filter((c) => c.name.toLowerCase().includes(needle))
    .sort((a, b) => b.paidRs - a.paidRs)
    .slice(0, 8);

  const works: Work[] = [];
  for (const w of ds.works) {
    if (works.length >= limit) break;
    if (
      w.desc.toLowerCase().includes(needle) ||
      w.job?.toLowerCase().includes(needle) ||
      w.wo?.toLowerCase().includes(needle) ||
      w.contractor?.toLowerCase().includes(needle)
    ) works.push(w);
  }
  return { wards, contractors, works };
}

export function useDataset(): Dataset | null {
  const s = useData();
  return useMemo(() => (s.status === "ready" ? s : null), [s]);
}

// ---- IFMS documents, one shard per first three characters of the job number
const shardCache = new Map<string, Promise<Record<string, JobEvidence> | null>>();

export function useEvidence(job: string | undefined): Loadable<{ ev: JobEvidence | null }> {
  const [state, setState] = useState<Loadable<{ ev: JobEvidence | null }>>({ status: "loading" });
  useEffect(() => {
    if (!job) { setState({ status: "ready", ev: null }); return; }
    const key = job.slice(0, 3).replace(/[^A-Za-z0-9]/g, "_");
    let p = shardCache.get(key);
    if (!p) { p = getJSON<Record<string, JobEvidence>>(`evidence/${key}.json`); shardCache.set(key, p); }
    let live = true;
    setState({ status: "loading" });
    p.then((s) => live && setState({ status: "ready", ev: s?.[job] ?? null }))
      .catch((e) => { shardCache.delete(key); if (live) setState({ status: "error", message: String(e) }); });
    return () => { live = false; };
  }, [job]);
  return state;
}

// ---- small files loaded on demand, cached for the session
const fileCache = new Map<string, Promise<unknown>>();
function useFile<T>(name: string): Loadable<{ data: T }> {
  const [state, setState] = useState<Loadable<{ data: T }>>({ status: "loading" });
  useEffect(() => {
    let p = fileCache.get(name) as Promise<T | null> | undefined;
    if (!p) { p = getJSON<T>(name); fileCache.set(name, p); }
    let live = true;
    p.then((d) => live && setState(d ? { status: "ready", data: d } : { status: "empty" }))
      .catch((e) => { fileCache.delete(name); if (live) setState({ status: "error", message: String(e) }); });
    return () => { live = false; };
  }, [name]);
  return state;
}
export const useAreas = () => useFile<AreasFile>("areas.json");
export const useAreaMap = () => useFile<MapWard[]>("areas-map.json");
export const useCity = () => useFile<CityFile>("city.json");
