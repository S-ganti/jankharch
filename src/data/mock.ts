// ---------------------------------------------------------------------------
// JanKharch mock data engine — ~100 seeded, deterministic Bengaluru projects.
// Every project carries the full public-money trail:
// Budget → Approval → Tender → Contractor → Work Order → Payments →
// Geo-tagged Progress → Completion Certificate → Audit → Citizen Feedback
// ---------------------------------------------------------------------------

export type Category =
  | "Roads"
  | "Water"
  | "Parks"
  | "Buildings"
  | "Hospitals"
  | "Schools"
  | "Drainage"
  | "Lighting"
  | "Transport"
  | "Waste";

export type Status =
  | "Approved"
  | "Tender Published"
  | "Tender Awarded"
  | "Work Order Issued"
  | "In Progress"
  | "Completed";

export interface Area {
  name: string;
  ward: number;
  zone: string;
  x: number; // position on the 1000x1000 city canvas
  y: number;
}

export interface Department {
  short: string;
  full: string;
  head: string;
  color: string;
}

export interface Contractor {
  id: string;
  name: string;
  city: string;
  activeProjects: number;
  completedProjects: number;
  onTimePct: number;
  rating: number;
}

export interface TimelineEvent {
  stage: string;
  title: string;
  date: string; // ISO
  detail: string;
  amountL?: number;
  done: boolean;
}

export interface Doc {
  name: string;
  type: "PDF" | "XLSX" | "IMG";
  sizeKb: number;
  date: string;
}

export interface Project {
  id: string;
  tenderNo: string;
  name: string;
  category: Category;
  deptShort: string;
  area: string;
  ward: number;
  zone: string;
  x: number;
  y: number;
  budgetL: number; // lakh
  spentL: number;
  status: Status;
  delayed: boolean;
  approvalDate: string;
  expectedCompletion: string;
  contractorId: string | null;
  progressPct: number;
  paymentsCount: number;
  aiSummary: string;
  riskFlags: string[];
  documents: Doc[];
  timeline: TimelineEvent[];
  breakdown: { label: string; pct: number }[];
  lastUpdate: string;
}

// ---- Seeded PRNG (mulberry32) — same data every load ----------------------
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260714);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (a: number, b: number) => a + rand() * (b - a);
const int = (a: number, b: number) => Math.floor(between(a, b + 1));

// ---- Geography -------------------------------------------------------------
export const AREAS: Area[] = [
  { name: "Yelahanka", ward: 4, zone: "Yelahanka", x: 470, y: 110 },
  { name: "Hebbal", ward: 21, zone: "East", x: 468, y: 252 },
  { name: "Hennur", ward: 24, zone: "East", x: 575, y: 250 },
  { name: "HBR Layout", ward: 25, zone: "East", x: 592, y: 305 },
  { name: "Banaswadi", ward: 27, zone: "East", x: 630, y: 335 },
  { name: "Peenya", ward: 41, zone: "West", x: 300, y: 250 },
  { name: "Yeshwanthpur", ward: 43, zone: "West", x: 362, y: 328 },
  { name: "Malleshwaram", ward: 45, zone: "West", x: 402, y: 382 },
  { name: "Rajajinagar", ward: 99, zone: "West", x: 332, y: 405 },
  { name: "Vijayanagar", ward: 123, zone: "West", x: 300, y: 482 },
  { name: "Nagarbhavi", ward: 128, zone: "West", x: 238, y: 452 },
  { name: "Shivajinagar", ward: 91, zone: "Central", x: 498, y: 418 },
  { name: "CBD (MG Road)", ward: 110, zone: "Central", x: 525, y: 462 },
  { name: "Ulsoor", ward: 90, zone: "Central", x: 562, y: 440 },
  { name: "Indiranagar", ward: 80, zone: "East", x: 622, y: 452 },
  { name: "Domlur", ward: 112, zone: "East", x: 602, y: 495 },
  { name: "KR Puram", ward: 52, zone: "Mahadevapura", x: 752, y: 378 },
  { name: "Mahadevapura", ward: 54, zone: "Mahadevapura", x: 782, y: 442 },
  { name: "Whitefield", ward: 84, zone: "Mahadevapura", x: 872, y: 428 },
  { name: "Marathahalli", ward: 85, zone: "Mahadevapura", x: 732, y: 512 },
  { name: "Bellandur", ward: 150, zone: "Mahadevapura", x: 705, y: 602 },
  { name: "Sarjapur Road", ward: 151, zone: "Bommanahalli", x: 742, y: 692 },
  { name: "HSR Layout", ward: 174, zone: "Bommanahalli", x: 622, y: 642 },
  { name: "Koramangala", ward: 148, zone: "South", x: 580, y: 560 },
  { name: "BTM Layout", ward: 176, zone: "South", x: 542, y: 640 },
  { name: "Jayanagar", ward: 169, zone: "South", x: 482, y: 602 },
  { name: "Basavanagudi", ward: 154, zone: "South", x: 442, y: 548 },
  { name: "Banashankari", ward: 183, zone: "South", x: 398, y: 652 },
  { name: "JP Nagar", ward: 178, zone: "South", x: 482, y: 685 },
  { name: "Bommanahalli", ward: 175, zone: "Bommanahalli", x: 592, y: 722 },
  { name: "Electronic City", ward: 191, zone: "Bommanahalli", x: 622, y: 852 },
  { name: "RR Nagar", ward: 160, zone: "RR Nagar", x: 252, y: 578 },
  { name: "Kengeri", ward: 159, zone: "RR Nagar", x: 178, y: 622 },
];

export const DEPARTMENTS: Department[] = [
  { short: "BBMP", full: "Bruhat Bengaluru Mahanagara Palike", head: "Chief Commissioner, BBMP", color: "#3c49e8" },
  { short: "BWSSB", full: "Bangalore Water Supply & Sewerage Board", head: "Chairman, BWSSB", color: "#0e7490" },
  { short: "BDA", full: "Bangalore Development Authority", head: "Commissioner, BDA", color: "#7c3aed" },
  { short: "BESCOM", full: "Bangalore Electricity Supply Company", head: "Managing Director, BESCOM", color: "#d99720" },
  { short: "BMRCL", full: "Bangalore Metro Rail Corporation Ltd", head: "Managing Director, BMRCL", color: "#309865" },
  { short: "PWD", full: "Public Works Department, GoK", head: "Chief Engineer, PWD", color: "#b84210" },
  { short: "DULT", full: "Directorate of Urban Land Transport", head: "Commissioner, DULT", color: "#0891b2" },
  { short: "BSCL", full: "Bengaluru Smart City Limited", head: "Managing Director, BSCL", color: "#be185d" },
  { short: "H&FW", full: "Health & Family Welfare Department", head: "Commissioner, H&FW", color: "#dc2626" },
  { short: "DSEL", full: "Department of School Education & Literacy", head: "Commissioner, DSEL", color: "#207a50" },
];

export const CONTRACTORS: Contractor[] = [
  { id: "C-101", name: "NCC Limited", city: "Hyderabad", activeProjects: 9, completedProjects: 34, onTimePct: 78, rating: 4.1 },
  { id: "C-102", name: "L&T Construction", city: "Chennai", activeProjects: 6, completedProjects: 41, onTimePct: 88, rating: 4.5 },
  { id: "C-103", name: "RNS Infrastructure Pvt Ltd", city: "Bengaluru", activeProjects: 11, completedProjects: 27, onTimePct: 64, rating: 3.6 },
  { id: "C-104", name: "URC Constructions", city: "Erode", activeProjects: 5, completedProjects: 22, onTimePct: 81, rating: 4.2 },
  { id: "C-105", name: "KMV Projects Ltd", city: "Bengaluru", activeProjects: 8, completedProjects: 19, onTimePct: 59, rating: 3.4 },
  { id: "C-106", name: "Ramky Infrastructure", city: "Hyderabad", activeProjects: 4, completedProjects: 16, onTimePct: 72, rating: 3.9 },
  { id: "C-107", name: "BSCPL Infrastructure", city: "Hyderabad", activeProjects: 3, completedProjects: 14, onTimePct: 76, rating: 4.0 },
  { id: "C-108", name: "Shankaranarayana Constructions", city: "Bengaluru", activeProjects: 7, completedProjects: 31, onTimePct: 69, rating: 3.8 },
  { id: "C-109", name: "GKC Projects Ltd", city: "Hyderabad", activeProjects: 5, completedProjects: 12, onTimePct: 66, rating: 3.5 },
  { id: "C-110", name: "Vijay Nirman Company", city: "Visakhapatnam", activeProjects: 2, completedProjects: 9, onTimePct: 84, rating: 4.3 },
  { id: "C-111", name: "DRN Infrastructure", city: "Bengaluru", activeProjects: 6, completedProjects: 15, onTimePct: 61, rating: 3.3 },
  { id: "C-112", name: "Ocean Constructions (India)", city: "Bengaluru", activeProjects: 4, completedProjects: 18, onTimePct: 74, rating: 3.9 },
  { id: "C-113", name: "Rajhans Infra Developers", city: "Bengaluru", activeProjects: 3, completedProjects: 7, onTimePct: 55, rating: 3.0 },
  { id: "C-114", name: "Patel Engineering Co", city: "Mumbai", activeProjects: 2, completedProjects: 11, onTimePct: 80, rating: 4.1 },
];

// ---- Naming templates ------------------------------------------------------
const NAME_TEMPLATES: Record<Category, string[]> = {
  Roads: [
    "Road Resurfacing & Pothole Repair",
    "White-Topping Works — Phase %P",
    "TenderSURE Road Redesign",
    "Junction Improvement & Signalisation",
    "Footpath & Kerb Upgradation",
    "Arterial Road Widening — Package %P",
  ],
  Water: [
    "Water Pipeline Upgrade",
    "Cauvery Stage V Distribution Network",
    "Sewage Treatment Plant Upgrade",
    "Borewell Recharge & RO Plant",
    "Underground Drainage Replacement",
  ],
  Parks: [
    "Park Renovation & Play Area",
    "Lake Rejuvenation & Wetland Works",
    "Tree Park Development",
    "Walking Track & Open Gym",
  ],
  Buildings: [
    "Ward Office Complex Construction",
    "Indira Canteen Refurbishment",
    "Multi-Level Car Park",
    "Public Library Modernisation",
    "Community Hall Construction",
  ],
  Hospitals: [
    "Primary Health Centre Upgradation",
    "Namma Clinic Fit-Out",
    "Maternity Home Modernisation",
    "Referral Hospital — New OPD Block",
  ],
  Schools: [
    "Govt School Smart Classrooms",
    "School Building Repair & Toilet Block",
    "Anganwadi Centre Construction",
    "School Playground Development",
  ],
  Drainage: [
    "Storm Water Drain Remodelling",
    "Rajakaluve Desilting & Retaining Wall",
    "Flood Mitigation Culvert Works",
    "Shoulder Drain & Silt Trap Works",
  ],
  Lighting: [
    "LED Street Light Conversion",
    "High-Mast Lighting at Junctions",
    "Smart Pole Installation — Phase %P",
  ],
  Transport: [
    "Pedestrian Skywalk Construction",
    "Metro Feeder Bus Bays",
    "TTMC Upgradation",
    "Cycle Lane Network — Package %P",
  ],
  Waste: [
    "Dry Waste Collection Centre",
    "Biomethanisation Plant (5 TPD)",
    "Waste Transfer Station Modernisation",
  ],
};

const CATEGORY_DEPTS: Record<Category, string[]> = {
  Roads: ["BBMP", "BDA", "PWD"],
  Water: ["BWSSB", "BBMP"],
  Parks: ["BBMP", "BDA"],
  Buildings: ["BBMP", "BDA", "BSCL", "PWD"],
  Hospitals: ["H&FW", "BBMP"],
  Schools: ["DSEL", "BBMP"],
  Drainage: ["BBMP", "BSCL"],
  Lighting: ["BESCOM", "BSCL", "BBMP"],
  Transport: ["DULT", "BMRCL", "BBMP"],
  Waste: ["BBMP"],
};

const BUDGET_RANGE_L: Record<Category, [number, number]> = {
  Roads: [120, 4500],
  Water: [300, 3600],
  Parks: [45, 480],
  Buildings: [90, 2600],
  Hospitals: [140, 1900],
  Schools: [35, 420],
  Drainage: [180, 2400],
  Lighting: [60, 850],
  Transport: [220, 3800],
  Waste: [70, 900],
};

const RISK_POOL = [
  "Single bidder participated in the tender process",
  "Cost revised upward by 18% after tender award",
  "Contractor has 2 delayed projects in the last 3 years",
  "Payment released ahead of measured progress",
  "No geo-tagged progress photos uploaded in 90+ days",
  "Tender awarded 4 days after publication — unusually fast",
  "Work order issued before environmental clearance",
  "Milestone slippage of 3+ months against work order",
];

export const STAGES = [
  "Budget Allocation",
  "Approval",
  "Tender Published",
  "Tender Awarded",
  "Work Order",
  "Payments",
  "Geo-tagged Progress",
  "Completion Certificate",
  "Audit",
  "Citizen Feedback",
] as const;

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
const TODAY = new Date("2026-07-14");

function money(l: number): string {
  return l >= 100 ? `₹${(l / 100).toFixed(l >= 1000 ? 0 : 1)} Cr` : `₹${Math.round(l)} L`;
}

// ---- Generator -------------------------------------------------------------
function buildProject(i: number, fixed?: Partial<Project> & { statusHint?: Status }): Project {
  const area = fixed?.area ? AREAS.find((a) => a.name === fixed.area)! : pick(AREAS);
  const category = (fixed?.category as Category) ?? pick(Object.keys(NAME_TEMPLATES) as Category[]);
  const deptShort = fixed?.deptShort ?? pick(CATEGORY_DEPTS[category]);
  const [lo, hi] = BUDGET_RANGE_L[category];
  const budgetL = fixed?.budgetL ?? Math.round(between(lo, hi) / 5) * 5;
  const name =
    fixed?.name ??
    `${pick(NAME_TEMPLATES[category]).replace("%P", String(int(1, 4)))} — ${area.name}`;

  // Stage progression: 0..9 index into STAGES
  const stageWeights = [0.04, 0.08, 0.12, 0.14, 0.1, 0.2, 0.14, 0.08, 0.06, 0.04];
  let r = rand();
  let stageIdx = 0;
  for (let s = 0; s < stageWeights.length; s++) {
    r -= stageWeights[s];
    if (r <= 0) {
      stageIdx = s;
      break;
    }
  }
  if (fixed?.statusHint === "Tender Awarded") stageIdx = 3;
  if (fixed?.statusHint === "In Progress") stageIdx = 6;
  if (fixed?.statusHint === "Completed") stageIdx = 9;

  const status: Status =
    stageIdx <= 1 ? "Approved"
    : stageIdx === 2 ? "Tender Published"
    : stageIdx === 3 ? "Tender Awarded"
    : stageIdx === 4 ? "Work Order Issued"
    : stageIdx <= 6 ? "In Progress"
    : "Completed";

  const delayed = status === "In Progress" && rand() < 0.28;

  // Dates walked forward from a random approval date
  const start = addDays(TODAY, -int(140, 900));
  let cursor = new Date(start);
  const contractor = stageIdx >= 3 ? pick(CONTRACTORS) : null;
  const paymentsCount = stageIdx >= 5 ? int(1, 5) : 0;
  const progressPct =
    status === "Completed" ? 100
    : stageIdx >= 5 ? int(delayed ? 15 : 30, delayed ? 55 : 85)
    : stageIdx === 4 ? int(2, 12)
    : 0;
  const spentL =
    status === "Completed"
      ? Math.round(budgetL * between(0.92, 1.14))
      : Math.round(budgetL * (progressPct / 100) * between(0.75, 1.1));

  const timeline: TimelineEvent[] = [];
  const push = (stage: string, title: string, detail: string, gapDays: [number, number], amountL?: number) => {
    cursor = addDays(cursor, int(gapDays[0], gapDays[1]));
    const done = timeline.length <= stageIdx && cursor <= TODAY;
    timeline.push({ stage, title, date: iso(cursor), detail, amountL, done });
  };

  push("Budget Allocation", "Budget line item created", `${money(budgetL)} allocated under the ${deptShort} ${category.toLowerCase()} programme for FY ${cursor.getFullYear()}–${(cursor.getFullYear() + 1) % 100}.`, [0, 0], budgetL);
  push("Approval", "Administrative approval", `Approved by the ${deptShort} standing committee. File no. ${deptShort}/AA/${cursor.getFullYear()}/${int(100, 999)}.`, [14, 45]);
  const bids = int(1, 7);
  push("Tender Published", "Tender published on e-Procurement portal", `Open tender invited on the Karnataka e-Procurement portal. ${bids} bid${bids > 1 ? "s" : ""} received.`, [18, 60]);
  push("Tender Awarded", "Tender awarded", contractor ? `Awarded to ${contractor.name} at ${between(-8, 12) > 0 ? "+" : "−"}${Math.abs(between(2, 9)).toFixed(1)}% of estimate.` : "Evaluation of technical bids in progress.", [25, 70]);
  push("Work Order", "Work order issued", `Work order with ${int(6, 18)}-month completion window. Site handed over to contractor.`, [8, 30]);
  for (let p = 1; p <= Math.max(paymentsCount, 1); p++) {
    if (p === 1)
      push("Payments", `Payment tranche #${p} released`, `Running account bill #${p} certified by the executive engineer.`, [35, 80], Math.round((spentL / Math.max(paymentsCount, 1)) * between(0.8, 1.2)));
    else
      push("Payments", `Payment tranche #${p} released`, `Running account bill #${p} against measured progress of ${Math.min(progressPct, p * 20 + int(0, 10))}%.`, [30, 75], Math.round((spentL / Math.max(paymentsCount, 1)) * between(0.8, 1.2)));
  }
  push("Geo-tagged Progress", "Geo-tagged site update", delayed ? `Progress at ${progressPct}% — behind schedule. Last site photo uploaded ${int(30, 110)} days ago.` : `Progress at ${progressPct}% verified with geo-tagged site photographs.`, [20, 60]);
  push("Completion Certificate", "Completion certificate", "Work measured, verified and certified complete by the assistant executive engineer.", [30, 90]);
  push("Audit", "Audit & reconciliation", "Expenditure reconciled in the department audit. No material variance reported.", [40, 80]);
  push("Citizen Feedback", "Citizen feedback window", "Open for citizen ratings and issue reports for 90 days after completion.", [10, 25]);

  // Mark done flags properly: events up to current stage are done
  const stageOrder: string[] = [...STAGES];
  timeline.forEach((ev) => {
    const evIdx = stageOrder.indexOf(ev.stage);
    ev.done = evIdx < stageIdx || (evIdx === stageIdx && new Date(ev.date) <= TODAY);
  });

  // Completed stages can never sit in the future: if the walked dates overshot
  // today, shift the whole trail back so the last done event lands in the past.
  const lastDone = [...timeline].reverse().find((e) => e.done);
  if (lastDone) {
    const overshootMs = new Date(lastDone.date).getTime() - TODAY.getTime();
    if (overshootMs > 0) {
      const shiftDays = Math.ceil(overshootMs / 86400000) + int(5, 45);
      timeline.forEach((ev) => {
        ev.date = iso(addDays(new Date(ev.date), -shiftDays));
      });
    }
  }

  const approvalDate = timeline[1].date;
  const expectedCompletion = iso(addDays(new Date(timeline[4].date), int(180, 540)));

  const riskFlags: string[] = [];
  if (delayed) riskFlags.push(pick([RISK_POOL[7], RISK_POOL[4]]));
  if (rand() < 0.18) riskFlags.push(pick(RISK_POOL.slice(0, 6)));
  if (rand() < 0.07) riskFlags.push(pick(RISK_POOL));

  const docs: Doc[] = [
    { name: "Detailed Project Report.pdf", type: "PDF", sizeKb: int(800, 4200), date: timeline[1].date },
    { name: "Tender Notification.pdf", type: "PDF", sizeKb: int(120, 600), date: timeline[2].date },
  ];
  if (stageIdx >= 3) docs.push({ name: "Letter of Acceptance.pdf", type: "PDF", sizeKb: int(90, 300), date: timeline[3].date });
  if (stageIdx >= 4) docs.push({ name: "Work Order.pdf", type: "PDF", sizeKb: int(150, 500), date: timeline[4].date });
  if (stageIdx >= 5) docs.push({ name: "Measurement Book Extract.xlsx", type: "XLSX", sizeKb: int(60, 240), date: timeline[5].date });
  if (stageIdx >= 6) docs.push({ name: "Geo-tagged Site Photos.zip", type: "IMG", sizeKb: int(2400, 9800), date: timeline[timeline.length - 4].date });
  if (status === "Completed") docs.push({ name: "Completion Certificate.pdf", type: "PDF", sizeKb: int(90, 280), date: timeline[timeline.length - 3].date });

  const breakdown =
    category === "Roads"
      ? [
          { label: "Civil works", pct: 62 },
          { label: "Material & bitumen", pct: 22 },
          { label: "Labour", pct: 9 },
          { label: "Supervision & QC", pct: 4 },
          { label: "Contingency", pct: 3 },
        ]
      : [
          { label: "Civil & structural works", pct: 55 },
          { label: "Equipment & material", pct: 26 },
          { label: "Labour", pct: 11 },
          { label: "Consultancy & design", pct: 5 },
          { label: "Contingency", pct: 3 },
        ];

  const completionEv = timeline.find((e) => e.stage === "Completion Certificate")!;
  const statusSentence =
    status === "Completed"
      ? completionEv.done
        ? `Work was completed and certified on ${completionEv.date}.`
        : "Work is physically complete; the completion certificate is being processed."
      : status === "In Progress"
        ? `Work is ${delayed ? "running behind schedule" : "on track"} at ${progressPct}% physical progress.`
        : status === "Approved"
          ? "The project has administrative approval and is awaiting tendering."
          : `The project is at the ${status.toLowerCase()} stage.`;

  const paySentence =
    paymentsCount > 0
      ? ` ${money(spentL)} (${Math.round((spentL / budgetL) * 100)}% of budget) has been released across ${paymentsCount} payment tranche${paymentsCount > 1 ? "s" : ""}.`
      : " No payments have been released yet.";

  const riskSentence = riskFlags.length
    ? ` ⚠ ${riskFlags.length} risk signal${riskFlags.length > 1 ? "s" : ""} detected — most notably: ${riskFlags[0].toLowerCase()}.`
    : " No unusual patterns detected in the money trail.";

  const aiSummary = `${money(budgetL)} sanctioned for ${category.toLowerCase()} work in ${area.name} (Ward ${area.ward}) under ${deptShort}.${contractor ? ` Executed by ${contractor.name}.` : ""} ${statusSentence}${paySentence}${riskSentence}`;

  const id = `JK-${2024 + (i % 3)}-${String(1000 + i)}`;
  return {
    id,
    tenderNo: `${deptShort}/TND/${timeline[2].date.slice(0, 4)}/${String(2400 + i * 7).slice(0, 4)}`,
    name,
    category,
    deptShort,
    area: area.name,
    ward: area.ward,
    zone: area.zone,
    x: Math.round(area.x + between(-26, 26)),
    y: Math.round(area.y + between(-26, 26)),
    budgetL,
    spentL,
    status,
    delayed,
    approvalDate,
    expectedCompletion,
    contractorId: contractor?.id ?? null,
    progressPct,
    paymentsCount,
    aiSummary,
    riskFlags,
    documents: docs,
    timeline,
    breakdown,
    lastUpdate: timeline.filter((t) => t.done).slice(-1)[0]?.date ?? approvalDate,
  };
}

// The four showcase projects from the brief, then ~96 generated ones.
const seeded: Project[] = [
  buildProject(0, { name: "Road Resurfacing — 80 Feet Road", category: "Roads", area: "Domlur", deptShort: "BBMP", budgetL: 840, statusHint: "Tender Awarded" }),
  buildProject(1, { name: "Storm Water Drain Remodelling — Outer Ring", category: "Drainage", area: "Mahadevapura", deptShort: "BBMP", budgetL: 1200, statusHint: "In Progress" }),
  buildProject(2, { name: "Park Renovation & Play Area — Defence Colony", category: "Parks", area: "Indiranagar", deptShort: "BBMP", budgetL: 280, statusHint: "In Progress" }),
  buildProject(3, { name: "Water Pipeline Upgrade — Cauvery Stage V", category: "Water", area: "Whitefield", deptShort: "BWSSB", budgetL: 3100, statusHint: "Tender Awarded" }),
];
for (let i = 4; i < 100; i++) seeded.push(buildProject(i));

export const PROJECTS: Project[] = seeded;

export const contractorById = (id: string | null) =>
  CONTRACTORS.find((c) => c.id === id) ?? null;
export const deptByShort = (s: string) =>
  DEPARTMENTS.find((d) => d.short === s) ?? DEPARTMENTS[0];
export const projectById = (id: string) => PROJECTS.find((p) => p.id === id);

export const CATEGORIES = Object.keys(NAME_TEMPLATES) as Category[];

export const CATEGORY_META: Record<Category, { icon: string; color: string; mapColor: string }> = {
  Roads: { icon: "🛣", color: "#3c49e8", mapColor: "#5e6ef5" },
  Water: { icon: "💧", color: "#0e7490", mapColor: "#22d3ee" },
  Parks: { icon: "🌳", color: "#207a50", mapColor: "#52b481" },
  Buildings: { icon: "🏛", color: "#7c3aed", mapColor: "#a78bfa" },
  Hospitals: { icon: "🏥", color: "#dc2626", mapColor: "#f87171" },
  Schools: { icon: "🎓", color: "#d99720", mapColor: "#e4af3c" },
  Drainage: { icon: "🌊", color: "#0369a1", mapColor: "#38bdf8" },
  Lighting: { icon: "💡", color: "#b45309", mapColor: "#fbbf24" },
  Transport: { icon: "🚇", color: "#309865", mapColor: "#34d399" },
  Waste: { icon: "♻", color: "#57534e", mapColor: "#a8a29e" },
};

// City-wide stats for counters
export const CITY_STATS = (() => {
  const totalL = PROJECTS.reduce((s, p) => s + p.budgetL, 0);
  const spentL = PROJECTS.reduce((s, p) => s + p.spentL, 0);
  return {
    totalCr: Math.round(totalL / 100),
    spentCr: Math.round(spentL / 100),
    projects: PROJECTS.length,
    wards: new Set(PROJECTS.map((p) => p.ward)).size,
    delayed: PROJECTS.filter((p) => p.delayed).length,
    completed: PROJECTS.filter((p) => p.status === "Completed").length,
    flagged: PROJECTS.filter((p) => p.riskFlags.length > 0).length,
  };
})();
