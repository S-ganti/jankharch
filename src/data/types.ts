// Shapes of the files written by scripts/build-data.mjs into public/data/.

export type Category =
  | "Roads"
  | "Roads & drains"
  | "Drains"
  | "Water"
  | "Parks"
  | "Lighting"
  | "Waste"
  | "Health"
  | "Schools"
  | "Buildings"
  | "Other";

export const CATEGORIES: Category[] = [
  "Roads", "Roads & drains", "Drains", "Water", "Parks", "Lighting", "Waste", "Health", "Schools", "Buildings", "Other",
];

export type Flag = "paid-exceeds-order" | "identical-bills";

export interface Bill {
  /** IFMS work bill id */
  id?: string;
  no?: string;
  date?: string; // ISO yyyy-mm-dd: payment (RTGS) date when published
  /** bill register date, when the source gives a separate payment date */
  billDate?: string;
  /** RTGS payment reference */
  rtgs?: string;
  grossRs?: number;
  netRs?: number;
  deductionRs?: number;
  /** [source index into meta.sources, 1-based line number in that file] */
  src: [number, number];
  /** every published row for a bill paid in instalments (each row repeats the bill amount) */
  legs?: { date?: string; rtgs?: string; netRs?: number; src: [number, number] }[];
}

export interface Work {
  id: string;
  job?: string;
  wo?: string;
  /** "<regime>:<ward no>" or "common" for city-wide / office-code rows */
  ward: string;
  /** division/office code from the common file's ward column */
  office?: string;
  fy: string;
  desc: string;
  contractor?: string;
  sanctionedRs?: number;
  paidRs: number;
  bills: Bill[];
  category: Category;
  firstDate?: string;
  lastDate?: string;
  flags: Flag[];
}

export interface Source {
  file: string;
  kind: "works" | "boundaries" | "evidence";
  regime: string;
  /** set when the ward map was inferred rather than stated by the publisher */
  regimeNote?: string;
  fy?: string;
  sha256: string;
  rows: number;
  bytes: number;
  title: string;
  publisher: string;
  url: string;
  license: string;
  retrievedAt: string;
  columns?: Record<string, string>;
  unmappedColumns?: string[];
}

export interface Meta {
  builtAt: string;
  sources: Source[];
  totals: {
    works: number;
    bills: number;
    paidRs: number;
    sanctionedRs: number;
    contractors: number;
    wards: number;
  };
  fys: string[];
  regimes: string[];
  warnings: { kind: string; count: number; detail: string }[];
  repeated?: { bills: number; rows: number; rs: number };
  evidence?: {
    matchedBills: number;
    ledgerBills: number;
    jobs: number;
    jobMismatch: number;
    reconcile: { checked: number; equal: number; ledgerRs: number; ifmsRs: number };
    kept: Record<string, number>;
    droppedTypes: Record<string, number>;
    droppedByName?: number;
  };
}

/** Document coverage from the IFMS archive: number of ledger works with each kind of document. */
export interface Coverage {
  works: number;
  linked: number;
  approval: number;
  technical: number;
  tender: number;
  agreement: number;
  before: number;
  during: number;
  after: number;
  completion: number;
  quality: number;
  beforeAndAfter: number;
}

/** [document code, url tail relative to EVIDENCE_PORTAL or a full url] */
export type Doc = [string, string];

export interface JobEvidence {
  orders: Record<string, { date?: string; docs: Doc[] }>;
  heads: string[];
  funds: string[];
  bills: Record<string, { wo?: string; type?: string; docs: Doc[] }>;
}

export const EVIDENCE_PORTAL = "https://accounts.bbmp.gov.in/vssIFMS/Files";
export const docHref = (d: Doc) => (/^https?:/.test(d[1]) ? d[1] : EVIDENCE_PORTAL + d[1]);

export const DOC_LABEL: Record<string, string> = {
  EST: "Estimate", AS: "Administrative approval", TS: "Technical sanction", DPR: "Detailed project report",
  TEN: "Tender document", AGR: "Agreement", WO: "Work order", PMCWO: "Consultant's work order",
  SCHB: "Schedule B (bill of quantities)", PERT: "Work schedule (PERT chart)", MB: "Measurement book", BILL: "Bill",
  P1: "Photo before work", P2: "Photo during work", P3: "Photo after work",
  QC: "Quality-control report", IR: "Inspection report", PMC: "Consultant's report",
  CC: "Completion certificate", JC: "Joint certificate", RH: "Register of hand-over",
};

export interface Ward {
  key: string;
  regime: string;
  no: number;
  name: string;
  /** assembly constituency, when the boundary file publishes it */
  ac?: string;
  /** lon/lat rings (outer and holes mixed; even-odd fill) */
  rings: [number, number][][];
}

export const FLAG_TEXT: Record<Flag, { title: string; body: string }> = {
  "paid-exceeds-order": {
    title: "Payments exceed the recorded work-order amount",
    body: "The bills listed for this job add up to more than the work-order amount in the same file. Revised estimates or extra items can explain this; it is a question to ask, not a finding.",
  },
  "identical-bills": {
    title: "Two bills with the same amount on the same date",
    body: "Two instalments share an identical amount and date. This can be a legitimate split payment or a duplicate entry; the bill numbers below let you check.",
  },
};

// ---- summary.json and ward-cards.json: precomputed for citizens

export interface WorkBrief {
  id: string;
  desc: string;
  paidRs: number;
  ward: string;
  wardLabel: string;
  contractor?: string;
  fy: string;
  category: Category;
}

export interface Summary {
  builtAt: string;
  fys: string[];
  city: {
    paidRs: number;
    grossRs: number;
    netRs: number;
    deductionRs: number;
    works: number;
    bills: number;
    contractors: number;
    flagged: number;
    cityWide: { paidRs: number; works: number; share: number };
    byFy: { fy: string; paidRs: number; works: number; bills: number; files: number; medianWaitDays?: number }[];
    byCategory: { category: Category; paidRs: number; works: number; share: number }[];
    contractorsTop: { name: string; paidRs: number; works: number; wards: number; share: number }[];
    concentration: { top10Share: number; top100Share: number; halfBy: number; total: number };
    wait: { bills: number; of: number; medianDays?: number; buckets: { label: string; bills: number; share: number }[] };
    biggest: WorkBrief[];
    latest: WorkBrief[];
    gaps: { noWorkOrderAmount: number; noBillDate: number; worksWithoutBoundary: number };
    evidence?: Coverage;
    areas?: { id: string; name: string; paidRs: number; works: number; pop: number; perPersonRs?: number }[];
    areasMethod?: { unassignedRs: number; population: number };
  };
}

export interface WardCard {
  key: string;
  regime: string;
  no: number;
  name?: string;
  ac?: string;
  hasBoundary: boolean;
  /** wards on the other maps that contain this ward's centre */
  alsoIn: string[];
  paidRs: number;
  works: number;
  bills: number;
  flagged: number;
  byFy: Record<string, number>;
  byCategory: { category: Category; paidRs: number; share: number }[];
  contractors: { name: string; paidRs: number; share: number }[];
  biggest: WorkBrief[];
  medianWaitDays?: number;
  rank?: number;
  peers?: number;
  peerMedianRs?: number;
  evidence?: Coverage;
}

// ---- areas.json, areas-map.json, city.json: one set of places across the three ward maps

/** Plain names for the three ward maps used in the payment files. */
export const MAP_ERA: Record<string, { short: string; long: string }> = {
  "198": { short: "2015 ward map", long: "the 198-ward map used for the 2015 city election" },
  "243": { short: "2022 ward map", long: "the 243-ward map notified in 2022" },
  "225": { short: "2023 ward map", long: "the 225-ward map finalised in September 2023" },
};
export const mapEra = (regime: string) => MAP_ERA[regime]?.short ?? `${regime}-ward map`;

export interface AreaCard {
  id: string;
  name: string;
  /** seat reserved for SC/ST candidates */
  reserved?: string;
  /** Lok Sabha seat */
  mp?: string;
  pop: number;
  km2: number;
  paidRs: number;
  works: number;
  bills: number;
  perPersonRs?: number;
  byFy: Record<string, number>;
  /** money by the ward map the payment file used */
  byMap: Record<string, number>;
  byCategory: { category: Category; paidRs: number; share: number }[];
  contractors: { name: string; paidRs: number; share: number }[];
  biggest: WorkBrief[];
  medianWaitDays?: number;
  flagged: number;
  evidence: Coverage;
  neighbourhoods: { key: string; no: number; name: string; ka?: string; pop?: number; paidRs: number }[];
  older: { key: string; regime: string; no: number; name: string; paidRs: number; share?: number }[];
  centre: [number, number];
  rank?: number;
  rankPerPerson?: number;
}

/** [name, area id, kind, ward key?] */
export type Place = [string, string, "constituency" | "ward", string?];

export interface AreasFile {
  builtAt: string;
  fys: string[];
  areas: AreaCard[];
  places: Place[];
  method: {
    nest: Record<string, { wards: number; inside90: number; lowest: number | null }>;
    unassignedWorks: number;
    unassignedRs: number;
    population: number;
  };
}

export interface MapWard {
  key: string;
  no: number;
  name: string;
  area?: string;
  rings: [number, number][][];
}

export interface CityFile {
  builtAt: string;
  fys: string[];
  /** [area id | "city" | "none", fy, category, rupees, works] */
  matrix: [string, string, Category, number, number][];
  monthly: { m: string; rs: number; bills: number }[];
  marchShare: { fy: string; share: number; rs: number; total: number }[];
  billSizes: { label: string; bills: number; rs: number }[];
  waitByFy: Record<string, { bills: number; medianDays?: number; buckets: { label: string; bills: number }[] }>;
  payeeCurve: { total: number; cumShare: number[]; allShare: number };
  population: number;
}
