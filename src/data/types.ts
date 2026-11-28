// Shapes of the files written by scripts/build-data.mjs into public/data/.

export type Category =
  | "Roads"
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
  "Roads", "Drains", "Water", "Parks", "Lighting", "Waste", "Health", "Schools", "Buildings", "Other",
];

export type Flag = "paid-exceeds-order" | "identical-bills";

export interface Bill {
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
  kind: "works" | "boundaries";
  regime: string;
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
}

export interface Ward {
  key: string;
  regime: string;
  no: number;
  name: string;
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
