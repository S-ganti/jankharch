#!/usr/bin/env node
// JanKharch data pipeline — zero dependencies.
//
// Reads official/civic source files from data/raw/ and writes the normalised
// public dataset the site loads at runtime to public/data/:
//   meta.json   sources (with sha256), totals, warnings
//   wards.json  ward boundaries (lon/lat rings, simplified) per regime
//   works.json  one record per work (job number), with every bill instalment
//
// Inputs it understands:
//   *.csv            BBMP/GBA work-order & payment releases (OpenCity)
//   *.geojson|*.json ward boundary FeatureCollections
//   *.kml            ward boundary KML
//
// Run: npm run data
// Every bill keeps a pointer back to its source file + line so each figure on
// the site is traceable to a row in a published file.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
// JK_RAW / JK_OUT let tests point the pipeline at fixtures without touching real data.
const RAW = process.env.JK_RAW ?? join(ROOT, "data", "raw");
const OUT = process.env.JK_OUT ?? join(ROOT, "public", "data");
const SOURCES_FILE = join(ROOT, "data", "sources.json"); // optional human-maintained metadata

const warnings = new Map(); // kind -> {count, detail}
const warn = (kind, detail) => {
  const w = warnings.get(kind) ?? { kind, count: 0, detail };
  w.count += 1;
  warnings.set(kind, w);
};

// ---------------------------------------------------------------- CSV
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      rows.push(row); row = [];
    } else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

const norm = (h) => h.toLowerCase().replace(/[^a-z0-9]/g, "");

// Column synonyms, tested in order against normalised headers.
const COLUMNS = {
  ward: [/^wardno$/, /^wardnumber$/, /^wardnum$/, /^ward$/, /^wardid$/, /^newwardno$/, /^wardcode$/],
  wardName: [/^wardname$/, /^nameofward$/],
  job: [/^jobno$/, /^jobnumber$/, /^jobcode$/, /^job$/, /^jobnum$/],
  wo: [/^workorderno$/, /^workordernumber$/, /^wono$/, /^workorder$/, /^wonumber$/],
  desc: [/^nameofwork$/, /^nameofthework$/, /^workname$/, /^workdescription$/, /^description$/, /^desc$/, /^work$/, /^particulars$/],
  contractor: [/^contractorname$/, /^contractor$/, /^nameofcontractor$/, /^agency$/, /^agencyname$/, /^vendor$/, /^vendorname$/],
  sanctioned: [/^workorderamount$/, /^woamount$/, /^sanctionedamount$/, /^sanctionamount$/, /^estimatedcost$/, /^estimateamount$/, /^amountsanctioned$/, /^tenderamount$/],
  gross: [/^grossamount$/, /^billamount$/, /^grossbillamount$/, /^amount$/, /^gross$/, /^totalamount$/],
  net: [/^netamount$/, /^net$/, /^nett$/, /^nettamount$/, /^paidamount$/, /^amountpaid$/, /^netpaid$/, /^paymentamount$/],
  // OpenCity 2025-26 layout packs fields together: "JOB</a>description" and
  // "BR - no / date CBR - / Rtgs - no / date". Split in splitPacked().
  wodetails: [/^wodetails$/, /^workorderdetails$/],
  brdetails: [/^brnumber$/, /^brdetails$/],
  deduction: [/^deduction$/, /^deductions$/],
  // IFMS work bill id: the key that joins OpenCity rows to the IFMS archives
  billId: [/^id$/, /^workbillid$/],
  date: [/^paymentdate$/, /^paiddate$/, /^cbrdate$/, /^brdate$/, /^billdate$/, /^sbrdate$/, /^date$/, /^workorderdate$/, /^wodate$/],
  billNo: [/^cbrno$/, /^brno$/, /^sbrno$/, /^billno$/, /^billnumber$/],
  fy: [/^fy$/, /^financialyear$/, /^year$/, /^finyear$/],
  regime: [/^regime$/, /^wardregime$/],
};

function mapHeaders(headers) {
  const n = headers.map(norm);
  const map = {};
  for (const [key, patterns] of Object.entries(COLUMNS)) {
    for (const p of patterns) {
      const idx = n.findIndex((h, i) => p.test(h) && !Object.values(map).includes(i));
      if (idx !== -1) { map[key] = idx; break; }
    }
  }
  const unmapped = headers.filter((_, i) => !Object.values(map).includes(i));
  return { map, unmapped };
}

// ---------------------------------------------------------------- value parsing
function money(v) {
  if (v == null) return undefined;
  const s = String(v).replace(/[₹,\s]/g, "").replace(/rs\.?/i, "");
  if (s === "" || s === "-") return undefined;
  const x = Number(s);
  return Number.isFinite(x) ? x : undefined;
}

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function isoDate(v) {
  if (!v) return undefined;
  const s = String(v).trim();
  let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return fmt(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) return fmt(yr(+m[3]), +m[2], +m[1]);
  if ((m = s.match(/^(\d{1,2})[-/ ]([A-Za-z]{3})[A-Za-z]*[-/ ](\d{2,4})/))) {
    const mo = MON[m[2].toLowerCase()];
    if (mo) return fmt(yr(+m[3]), mo, +m[1]);
  }
  return undefined;
  function yr(y) { return y < 100 ? 2000 + y : y; }
  function fmt(y, mo, d) {
    if (y < 2000 || y > 2035 || mo < 1 || mo > 12 || d < 1 || d > 31) return undefined;
    return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
}

function fyOf(date) {
  const [y, m] = date.split("-").map(Number);
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

// "198-21-000007</a>Comprehensive Development of ..." → job + description
function splitWO(v) {
  const s = String(v ?? "");
  const i = s.search(/<\/a>/i);
  if (i === -1) return { desc: s.trim() };
  return { job: s.slice(0, i).replace(/<[^>]*>/g, "").trim(), desc: s.slice(i + 4).trim() };
}

// "BR - 000109 / 15-Sep-2021CBR - / Rtgs - 001464 / 01-Apr-2025"
// → bill register no + date, RTGS (payment) no + date. Any part may be blank.
function splitBR(v) {
  const s = String(v ?? "");
  const br = s.match(/\bBR\s*-\s*(\d*)\s*\/\s*(\d{1,2}-[A-Za-z]{3}-\d{4})?/);
  const rtgs = s.match(/Rtgs\s*-\s*(\d*)\s*\/\s*(\d{1,2}-[A-Za-z]{3}-\d{4})?/i);
  return {
    billNo: br?.[1] ? `BR ${br[1]}` : undefined,
    billDate: br?.[2] ? isoDate(br[2]) : undefined,
    rtgsNo: rtgs?.[1] || undefined,
    paidDate: rtgs?.[2] ? isoDate(rtgs[2]) : undefined,
  };
}

// The source appends the contractor's phone number to the name, and sometimes
// prefixes a vendor code. Phone numbers are personal data: never published.
const PHONE = /(\+?91[\s-]?)?[6-9]\d{9}|0\d{2,4}[\s-]?\d{6,8}/g;
function cleanContractor(v) {
  let s = String(v ?? "").trim();
  const code = s.match(/^(\d{5,6})\s+/);
  if (code) s = s.slice(code[0].length);
  const hadPhone = PHONE.test(s);
  PHONE.lastIndex = 0;
  s = s.replace(PHONE, " ").replace(/\s{2,}/g, " ").replace(/[\s,;/-]+$/, "").trim();
  return { name: s || undefined, code: code?.[1], hadPhone };
}
function stripPhones(s) {
  if (!s) return { s, n: 0 };
  let n = 0;
  const out = s.replace(PHONE, () => { n++; return "[number removed]"; });
  return { s: out, n };
}

function fyFromName(name) {
  const m = name.match(/(20\d\d)\s*[-_–]\s*(\d{2})(?!\d)/);
  if (m) return `${m[1]}-${m[2]}`;
  return undefined;
}

function regimeFromName(name) {
  const s = name.toLowerCase();
  if (/common/.test(s)) return "common";
  // Needs the word "ward" next to the number: hashed filenames can contain "243" by chance.
  const m = s.match(/(?:^|[^0-9])(198|225|243)[\s_-]*wards?/);
  return m ? m[1] : undefined;
}

const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------- categories
// Keyword classification of the work description. Approximate by design and
// labelled as such in the UI.
// Order matters: the first match wins. Short words are bounded so "street"
// does not match "tree" and "published" does not match "shed".
const CATEGORIES = [
  ["Drains", /\bstorm|\bswd\b|\bdrains?\b|\bdrainage\b|\bculverts?\b|rajakaluve|raja kaluve|\bnala\b|\bdesilt|\bsilt\b/i],
  ["Lighting", /street ?lights?\b|\blights?\b|\blighting\b|\blamps?\b|\bled\b|\belectrical\b|high ?mast/i],
  ["Roads", /\broads?\b|\basphalt|\bresurfac|\bfoot ?paths?\b|\bpot ?holes?\b|white ?topping|\btar\b|carriage ?way|\bjunctions?\b|\bflyovers?\b|\bunderpass|grade separator|\bkerbs?\b|\bmedians?\b|\bpavements?\b|tender ?sure/i],
  ["Water", /water ?supply|\bpipe ?lines?\b|\bbore ?wells?\b|\bro plant\b|\bsumps?\b|drinking water/i],
  ["Parks", /\bparks?\b|\bgardens?\b|\bplay ?grounds?\b|\blakes?\b|\btrees?\b|horticult|open gym|walking track/i],
  ["Waste", /\bgarbage\b|solid waste|\bswm\b|dry waste|\bwaste\b|\bsweeping\b|\bdebris\b/i],
  ["Health", /\bhospitals?\b|\bhealth\b|\bclinics?\b|\bmaternity\b|\bphc\b|\bdispensar/i],
  ["Schools", /\bschools?\b|\bcolleges?\b|\banganwadi|\beducation/i],
  ["Buildings", /\bbuildings?\b|\bhalls?\b|\boffices?\b|\btoilets?\b|\bcanteens?\b|\blibrar|compound wall|\bmarkets?\b|\bsheds?\b|\bcrematori|\bburial\b/i],
];
function categorise(desc) {
  // "Improvements to roads and drains" is the commonest work order; filing it under
  // either one alone would overstate that one. Give it its own kind.
  const road = CATEGORIES.find(([n]) => n === "Roads")[1], drain = CATEGORIES.find(([n]) => n === "Drains")[1];
  if (road.test(desc) && drain.test(desc)) return "Roads & drains";
  for (const [name, re] of CATEGORIES) if (re.test(desc)) return name;
  return "Other";
}

// ---------------------------------------------------------------- geometry
function parseGeoJSON(text) {
  const gj = JSON.parse(text);
  const feats = gj.type === "FeatureCollection" ? gj.features : gj.type === "Feature" ? [gj] : [];
  return feats.map((f) => {
    const g = f.geometry ?? {};
    const rings = g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : [];
    return { props: f.properties ?? {}, rings };
  });
}

function parseKML(text) {
  const out = [];
  for (const pm of text.match(/<Placemark[\s\S]*?<\/Placemark>/g) ?? []) {
    const props = {};
    const name = pm.match(/<name>([\s\S]*?)<\/name>/);
    if (name) props.name = name[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim();
    for (const m of pm.matchAll(/<SimpleData name="([^"]+)">([\s\S]*?)<\/SimpleData>/g)) props[m[1]] = m[2].trim();
    for (const m of pm.matchAll(/<Data name="([^"]+)">\s*<value>([\s\S]*?)<\/value>/g)) props[m[1]] = m[2].trim();
    const rings = [];
    for (const c of pm.matchAll(/<coordinates>([\s\S]*?)<\/coordinates>/g)) {
      const ring = c[1].trim().split(/\s+/).map((t) => t.split(",").slice(0, 2).map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
      if (ring.length > 2) rings.push(ring);
    }
    out.push({ props, rings });
  }
  return out;
}

function wardNoFromProps(props) {
  // In priority order: GBA 2023 KML carries both WardNo (1–243) and WardID (an
  // internal id like 4878); the ward number is the one the payments use.
  const entries = Object.entries(props).map(([k, v]) => [norm(k), v]);
  for (const want of ["wardno", "wardnumber", "kgiswardno", "newwardno", "wardnum", "ward", "wardid"]) {
    const hit = entries.find(([k]) => k === want);
    if (!hit) continue;
    const n = parseInt(String(hit[1]), 10);
    if (Number.isFinite(n)) return n;
  }
  // 2023 225-ward map: "proposed_ward_name_en": "3-Atturu"
  for (const [k, v] of Object.entries(props)) {
    const lead = /wardname/.test(norm(k)) && String(v).match(/^\s*(\d{1,3})\s*-/);
    if (lead) return +lead[1];
  }
  const m = String(props.name ?? props.Name ?? "").match(/\b(\d{1,3})\b/);
  return m ? +m[1] : undefined;
}

// The 2023 225-ward map publishes the assembly constituency ("150-YELAHANKA").
function acFromProps(props) {
  for (const [k, v] of Object.entries(props)) {
    if (/^(assemblyconstituencynameen|assemblyconstituency|acname|acnameen|constituency)$/.test(norm(k)) && typeof v === "string" && v.trim()) {
      const m = v.trim().match(/^(\d+)\s*-\s*(.+)$/);
      return m ? `${m[1]} · ${m[2].replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase())}` : clean(v);
    }
  }
  return undefined;
}

/** Extra facts some boundary files publish (the 2023 map does): population, Kannada name, Lok Sabha seat, area. */
function extraFromProps(props) {
  const get = (re) => { for (const [k, v] of Object.entries(props)) if (re.test(norm(k)) && v != null && String(v).trim()) return String(v).trim(); };
  const pop = Number(get(/^population$/));
  const km2 = Number(get(/^wardarea$/));
  const ka = get(/^nameka$/);
  const pc = get(/^parliamentaryconstituencynameen$/);
  const out = {};
  if (Number.isFinite(pop) && pop > 0) out.pop = pop;
  if (Number.isFinite(km2) && km2 > 0) out.km2 = Math.round(km2 * 100) / 100;
  if (ka) out.ka = ka.replace(/^\d+\s*-\s*/, "");
  if (pc) out.pc = pc.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase());
  return out;
}

function wardNameFromProps(props) {
  for (const [k, v] of Object.entries(props)) {
    if (/^(wardname|name|nameen|wardnamee|wardnameen|wardname_en)$/.test(norm(k)) && typeof v === "string" && /[a-z]/i.test(v)) {
      return clean(v.replace(/^\d+\s*[-.:]?\s*/, ""));
    }
  }
  return undefined;
}

// Bengaluru sits near lon 77.6, lat 12.97. A file with the pair transposed is
// a known defect in some published layers; fix it on read.
function fixOrder(rings) {
  const [a, b] = rings[0]?.[0] ?? [0, 0];
  if (a > 10 && a < 15 && b > 75 && b < 80) return rings.map((r) => r.map(([x, y]) => [y, x]));
  return rings;
}

// Douglas–Peucker simplification (tolerance in degrees). Closed rings (first
// point == last) are split at the vertex farthest from the start, otherwise
// the baseline has zero length and every vertex would be discarded.
function simplify(ring, tol) {
  if (ring.length < 5) return ring;
  const [fx, fy] = ring[0], [lx, ly] = ring[ring.length - 1];
  if (fx === lx && fy === ly) {
    let far = 1, best = -1;
    for (let i = 1; i < ring.length - 1; i++) {
      const d = Math.hypot(ring[i][0] - fx, ring[i][1] - fy);
      if (d > best) { best = d; far = i; }
    }
    const a = simplifyOpen(ring.slice(0, far + 1), tol);
    const b = simplifyOpen(ring.slice(far), tol);
    return [...a, ...b.slice(1)];
  }
  return simplifyOpen(ring, tol);
}

function simplifyOpen(ring, tol) {
  if (ring.length < 3) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const stack = [[0, ring.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let maxD = 0, idx = -1;
    const [x1, y1] = ring[s], [x2, y2] = ring[e];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-12;
    for (let i = s + 1; i < e; i++) {
      const d = Math.abs(dy * ring[i][0] - dx * ring[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol && idx !== -1) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  return ring.filter((_, i) => keep[i]);
}

const r5 = (n) => Math.round(n * 1e5) / 1e5;

// ---------------------------------------------------------------- insights
// Plain-language figures for citizens, computed once here so the front page and
// ward report cards load a small file instead of the whole ledger.

const DAY = 86400000;
const median = (xs) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

function inRings(rings, x, y) {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
function centroidOf(rings) {
  // Area-weighted centroid of the largest ring (good enough to find the overlapping ward).
  const r = rings.reduce((a, b) => (b.length > a.length ? b : a));
  let A = 0, cx = 0, cy = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const f = r[j][0] * r[i][1] - r[i][0] * r[j][1];
    A += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f;
  }
  return A ? [cx / (3 * A), cy / (3 * A)] : r[0];
}

// Days between a bill being registered and being paid; null when either is missing.
const waitDays = (b) => (b.billDate && b.date ? Math.round((Date.parse(b.date) - Date.parse(b.billDate)) / DAY) : null);
const WAIT_BUCKETS = [[0, 30, "under a month"], [31, 182, "1 to 6 months"], [183, 365, "6 to 12 months"], [366, 730, "1 to 2 years"], [731, Infinity, "over 2 years"]];

function writeInsights(list, wards, sources) {
  const fys = [...new Set(list.map((w) => w.fy))].filter((f) => /^\d{4}-\d{2}$/.test(f)).sort();
  const sum = (xs, f) => xs.reduce((t, x) => t + (f(x) ?? 0), 0);
  const bills = list.flatMap((w) => w.bills);
  const paidRs = sum(list, (w) => w.paidRs);

  // ---- year by year, with how many source files each year rests on
  const byFy = fys.map((fy) => {
    const ws = list.filter((w) => w.fy === fy);
    const bs = ws.flatMap((w) => w.bills);
    const waits = bs.map(waitDays).filter((d) => d != null && d >= 0);
    return {
      fy, paidRs: sum(ws, (w) => w.paidRs), works: ws.length, bills: bs.length,
      files: sources.filter((s) => s.kind === "works" && s.fy === fy).length,
      medianWaitDays: median(waits),
    };
  });

  // ---- what it was spent on
  const cats = {};
  for (const w of list) { const c = (cats[w.category] ??= { paidRs: 0, works: 0 }); c.paidRs += w.paidRs; c.works++; }
  const byCategory = Object.entries(cats).map(([category, v]) => ({ category, ...v, share: pct(v.paidRs, paidRs) })).sort((a, b) => b.paidRs - a.paidRs);

  // ---- who was paid
  const ctr = new Map();
  for (const w of list) {
    if (!w.contractor) continue;
    const c = ctr.get(w.contractor) ?? { name: w.contractor, paidRs: 0, works: 0, wards: new Set() };
    c.paidRs += w.paidRs; c.works++; if (w.ward !== "common") c.wards.add(w.ward);
    ctr.set(w.contractor, c);
  }
  const ranked = [...ctr.values()].sort((a, b) => b.paidRs - a.paidRs);
  const topShare = (n) => pct(sum(ranked.slice(0, n), (c) => c.paidRs), paidRs);
  // smallest number of contractors that together received half the money
  let acc = 0, halfBy = 0;
  for (const c of ranked) { acc += c.paidRs; halfBy++; if (acc >= paidRs / 2) break; }

  // ---- how long bills wait
  const waits = bills.map(waitDays).filter((d) => d != null && d >= 0);
  const waitBuckets = WAIT_BUCKETS.map(([lo, hi, label]) => {
    const n = waits.filter((d) => d >= lo && d <= hi).length;
    return { label, bills: n, share: pct(n, waits.length) };
  });

  const grossRs = sum(bills, (b) => b.grossRs);
  const netRs = sum(bills, (b) => b.netRs);
  const cityWide = list.filter((w) => w.ward === "common");
  const byKey = new Map(wards.map((w) => [w.key, w]));
  const wardLabel = (key) => {
    if (key === "common") return "City-wide";
    const [regime, no] = key.split(":");
    const b = byKey.get(key);
    const era = { 198: "2015 ward map", 243: "2022 ward map", 225: "2023 ward map" }[regime] ?? `${regime}-ward map`;
    return b && b.name !== `Ward ${no}` ? `${b.name} (ward ${no}, ${era})` : `Ward ${no}, ${era}`;
  };
  const short = (w) => ({ id: w.id, desc: w.desc.length > 140 ? w.desc.slice(0, 137) + "…" : w.desc, paidRs: w.paidRs, ward: w.ward, wardLabel: wardLabel(w.ward), contractor: w.contractor, fy: w.fy, category: w.category });

  const summary = {
    builtAt: new Date().toISOString(),
    fys,
    city: {
      paidRs, grossRs, netRs, deductionRs: grossRs - netRs,
      works: list.length, bills: bills.length, contractors: ctr.size,
      flagged: list.filter((w) => w.flags.length).length,
      cityWide: { paidRs: sum(cityWide, (w) => w.paidRs), works: cityWide.length, share: pct(sum(cityWide, (w) => w.paidRs), paidRs) },
      byFy, byCategory,
      contractorsTop: ranked.slice(0, 12).map((c) => ({ name: c.name, paidRs: c.paidRs, works: c.works, wards: c.wards.size, share: pct(c.paidRs, paidRs) })),
      concentration: { top10Share: topShare(10), top100Share: topShare(100), halfBy, total: ranked.length },
      wait: { bills: waits.length, of: bills.length, medianDays: median(waits), buckets: waitBuckets },
      biggest: [...list].sort((a, b) => b.paidRs - a.paidRs).slice(0, 8).map(short),
      latest: list.slice(0, 6).map(short),
      gaps: {
        noWorkOrderAmount: list.filter((w) => w.sanctionedRs == null).length,
        noBillDate: bills.filter((b) => !b.billDate).length,
        worksWithoutBoundary: list.filter((w) => w.ward !== "common" && !wards.some((x) => x.key === w.ward)).length,
      },
    },
  };

  // ---- ward report cards
  const byWard = new Map();
  for (const w of list) { if (w.ward === "common") continue; (byWard.get(w.ward) ?? byWard.set(w.ward, []).get(w.ward)).push(w); }
  const cents = new Map(wards.map((w) => [w.key, centroidOf(w.rings)]));
  const cards = {};
  for (const [key, ws] of byWard) {
    const regime = key.split(":")[0];
    const b = wards.find((x) => x.key === key);
    const wpaid = sum(ws, (w) => w.paidRs);
    const wc = {};
    for (const w of ws) wc[w.category] = (wc[w.category] ?? 0) + w.paidRs;
    const wctr = new Map();
    for (const w of ws) if (w.contractor) wctr.set(w.contractor, (wctr.get(w.contractor) ?? 0) + w.paidRs);
    const wwaits = ws.flatMap((w) => w.bills).map(waitDays).filter((d) => d != null && d >= 0);
    // wards on the other maps that contain this ward's centre: the same place, numbered differently
    const c = cents.get(key);
    const alsoIn = c ? wards.filter((x) => x.regime !== regime && inRings(x.rings, c[0], c[1])).map((x) => x.key) : [];
    cards[key] = {
      key, regime, no: Number(key.split(":")[1]), name: b?.name, ac: b?.ac, hasBoundary: !!b, alsoIn,
      paidRs: wpaid, works: ws.length, bills: sum(ws, (w) => w.bills.length), flagged: ws.filter((w) => w.flags.length).length,
      byFy: Object.fromEntries(fys.map((fy) => [fy, sum(ws.filter((w) => w.fy === fy), (w) => w.paidRs)]).filter(([, v]) => v)),
      byCategory: Object.entries(wc).map(([category, v]) => ({ category, paidRs: v, share: pct(v, wpaid) })).sort((a, b) => b.paidRs - a.paidRs),
      contractors: [...wctr].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, v]) => ({ name, paidRs: v, share: pct(v, wpaid) })),
      biggest: [...ws].sort((a, b) => b.paidRs - a.paidRs).slice(0, 5).map(short),
      medianWaitDays: median(wwaits),
    };
  }
  // rank within its own ward map: wards on different maps are different places
  for (const regime of new Set(Object.values(cards).map((c) => c.regime))) {
    const peers = Object.values(cards).filter((c) => c.regime === regime).sort((a, b) => b.paidRs - a.paidRs);
    const med = median(peers.map((p) => p.paidRs));
    peers.forEach((p, i) => { p.rank = i + 1; p.peers = peers.length; p.peerMedianRs = med; });
  }
  // boundary wards with no records still get a card, so a citizen never hits a dead end
  for (const w of wards) {
    if (cards[w.key]) continue;
    const c = cents.get(w.key);
    cards[w.key] = {
      key: w.key, regime: w.regime, no: w.no, name: w.name, ac: w.ac, hasBoundary: true,
      alsoIn: c ? wards.filter((x) => x.regime !== w.regime && inRings(x.rings, c[0], c[1])).map((x) => x.key) : [],
      paidRs: 0, works: 0, bills: 0, flagged: 0, byFy: {}, byCategory: [], contractors: [], biggest: [],
    };
  }

  writeFileSync(join(OUT, "summary.json"), JSON.stringify(summary));
  writeFileSync(join(OUT, "ward-cards.json"), JSON.stringify(cards));
}

// ---------------------------------------------------------------- main
function main() {
  mkdirSync(OUT, { recursive: true });
  let files = [];
  try { files = readdirSync(RAW).filter((f) => statSync(join(RAW, f)).isFile()); }
  catch { console.error(`No ${RAW} folder. Put source files there first.`); process.exit(1); }
  if (!files.length) { console.error(`${RAW} is empty. Put source files there first.`); process.exit(1); }

  const extra = (() => { try { return JSON.parse(readFileSync(SOURCES_FILE, "utf8")); } catch { return {}; } })();
  const sources = [];
  const seenHashes = new Map();
  const works = new Map();
  const wards = [];
  const report = [];

  for (const file of files.sort()) {
    const path = join(RAW, file);
    const buf = readFileSync(path);
    const sha256 = createHash("sha256").update(buf).digest("hex");
    const ext = extname(file).toLowerCase();
    const info = extra[file] ?? {};

    if (seenHashes.has(sha256)) {
      warn("duplicate-file", "Byte-identical source files skipped (kept the first)");
      report.push(`SKIP duplicate ${file} == ${seenHashes.get(sha256)}`);
      continue;
    }
    seenHashes.set(sha256, file);

    // ---- boundaries
    if (ext === ".kml" || ext === ".geojson" || (ext === ".json" && /ward|bound|map/i.test(file))) {
      const text = buf.toString("utf8");
      const feats = ext === ".kml" ? parseKML(text) : parseGeoJSON(text);
      const regime = info.regime ?? regimeFromName(file) ?? (feats.length >= 240 ? "243" : feats.length >= 195 && feats.length <= 200 ? "198" : "unknown");
      let n = 0;
      for (const f of feats) {
        const rings = fixOrder(f.rings).map((r) => simplify(r, 0.00025).map(([x, y]) => [r5(x), r5(y)])).filter((r) => r.length > 3);
        if (!rings.length) continue;
        const no = wardNoFromProps(f.props);
        if (no == null) { warn("boundary-no-ward-number", "Boundary features without a readable ward number were skipped"); continue; }
        wards.push({ key: `${regime}:${no}`, regime, no, name: wardNameFromProps(f.props) ?? `Ward ${no}`, ac: acFromProps(f.props), ...extraFromProps(f.props), rings });
        n++;
      }
      const sourceIndex = sources.push({
        file, kind: "boundaries", regime, sha256, rows: n, bytes: buf.length,
        title: info.title ?? `Ward boundaries (${regime}-ward regime)`,
        publisher: info.publisher ?? "OpenCity (data.opencity.in)",
        url: info.url ?? "https://data.opencity.in/",
        license: info.license ?? "As published by the source",
        retrievedAt: info.retrievedAt ?? statSync(path).mtime.toISOString().slice(0, 10),
      }) - 1;
      report.push(`BOUNDARIES ${file}: ${n} wards, regime ${regime} (source #${sourceIndex})`);
      continue;
    }

    if (ext !== ".csv") { report.push(`IGNORE ${file} (unsupported type)`); continue; }

    // ---- work orders & payments
    const rows = parseCSV(buf.toString("utf8"));
    // The header row is the first row containing a ward-like and a money-like column.
    let headerAt = rows.findIndex((r) => {
      const n = r.map(norm);
      return n.some((h) => /ward/.test(h)) && n.some((h) => /amount|amt|gross|net/.test(h));
    });
    if (headerAt === -1) headerAt = 0;
    const headers = rows[headerAt];
    const { map, unmapped } = mapHeaders(headers);
    const fileFY = info.fy ?? fyFromName(file);
    let fileRegime = info.regime ?? regimeFromName(file);
    let regimeNote;
    if (!fileRegime && map.ward != null) {
      // The publisher did not say which ward map the numbers belong to. Infer
      // 198 only when every numeric ward value fits it, and say so in the output.
      const nums = rows.slice(headerAt + 1).map((r) => clean(r[map.ward])).filter((v) => /^\d+$/.test(v)).map(Number).filter((n) => n > 0 && n < 300);
      const wardLike = nums.filter((n) => n <= 243);
      if (wardLike.length && wardLike.every((n) => n <= 198)) {
        fileRegime = "198";
        regimeNote = "Ward map inferred: the publisher does not state it, and every ward number in the file is between 1 and 198.";
        warn("regime-inferred", "A file's ward map was inferred from its ward numbers (see the data desk)");
      }
    }
    const srcIdx = sources.length;
    sources.push({
      file, kind: "works", regime: fileRegime ?? "unknown", regimeNote, fy: fileFY ?? "mixed", sha256, rows: 0, bytes: buf.length,
      title: info.title ?? `BBMP/GBA work orders and payments${fileFY ? ` ${fileFY}` : ""}${fileRegime ? ` (${fileRegime === "common" ? "common" : fileRegime + "-ward"} file)` : ""}`,
      publisher: info.publisher ?? "OpenCity (data.opencity.in), compiled from BBMP/GBA IFMS",
      // Exact dataset page only when data/sources.json gives it; otherwise the portal search.
      url: info.url ?? "https://data.opencity.in/dataset?q=bbmp+work+orders+and+payments",
      license: info.license ?? "Public Domain (as listed by OpenCity)",
      retrievedAt: info.retrievedAt ?? statSync(path).mtime.toISOString().slice(0, 10),
      columns: Object.fromEntries(Object.entries(map).map(([k, i]) => [k, headers[i]])),
      unmappedColumns: unmapped,
    });
    report.push(`WORKS ${file}: header row ${headerAt + 1}; mapped ${JSON.stringify(sources[srcIdx].columns)}; unmapped ${JSON.stringify(unmapped)}`);

    if (map.ward == null || (map.gross == null && map.net == null)) {
      warn("file-unreadable", "Files missing a ward or amount column were not loaded");
      report.push(`  !! ${file}: no ward or amount column found — not loaded`);
      continue;
    }

    let loaded = 0;
    const get = (r, k) => (map[k] != null ? clean(r[map[k]]) : "");
    for (let i = headerAt + 1; i < rows.length; i++) {
      const r = rows[i];
      const line = i + 1;
      const wardRaw = get(r, "ward");
      const gross = money(get(r, "gross"));
      const net = money(get(r, "net"));
      const amount = net ?? gross;
      // Summary rows put "Total" in whichever leading column is free.
      if (r.slice(0, Math.max(4, (map.ward ?? 0) + 1)).some((c) => /^(grand\s*)?(sub\s*)?total\b/i.test(c.trim())) || /^total\b/i.test(get(r, "desc"))) {
        warn("row-total", "Summary/total rows were skipped");
        continue;
      }
      if (amount == null) { warn("row-no-amount", "Rows with no readable amount were skipped"); continue; }

      let ward;
      const wn = parseInt(wardRaw, 10);
      const regime = get(r, "regime") || fileRegime || "unknown";
      let office;
      if (regime === "common" || (/^\d+$/.test(regime) && Number.isFinite(wn) && wn > Number(regime))) {
        // The common file's ward column holds division/office codes (e.g. 303, 317), not wards.
        ward = "common";
        office = wardRaw || undefined;
      } else if (Number.isFinite(wn) && String(wn) === wardRaw.replace(/^0+/, "")) ward = `${regime}:${wn}`;
      else {
        ward = "common";
        if (wardRaw) warn("ward-office-code", "Rows whose ward column holds an office code or text were filed under 'city-wide / common'");
        else warn("row-no-ward", "Rows with an empty ward column were filed under 'city-wide / common'");
      }

      const packedWO = map.wodetails != null ? splitWO(get(r, "wodetails")) : {};
      const packedBR = map.brdetails != null ? splitBR(get(r, "brdetails")) : {};
      const date = isoDate(get(r, "date")) ?? packedBR.paidDate ?? packedBR.billDate;
      if (map.brdetails != null && !packedBR.paidDate) warn("row-no-paid-date", "Rows with no RTGS payment date use the bill register date");
      const fy = get(r, "fy") || fileFY || (date ? fyOf(date) : "unknown");
      const job = get(r, "job") || packedWO.job || "";
      const wo = get(r, "wo");
      const descRaw = get(r, "desc") || packedWO.desc || "";
      const { s: descClean, n: descPhones } = stripPhones(descRaw);
      if (descPhones) { warn("desc-phone-removed", "Phone-like numbers in work descriptions were removed"); report.push(`  phone-like number removed from description, line ${line}`); }
      const ctr = cleanContractor(get(r, "contractor"));
      if (ctr.hadPhone) warn("contractor-phone-removed", "Phone numbers appended to contractor names were removed (personal data)");
      const key = `${fy}|${job || wo || `${file}#${line}`}`;
      if (!job && !wo) warn("row-no-job", "Rows with no job or work-order number were kept as single-bill works");

      let w = works.get(key);
      if (!w) {
        w = {
          id: `${fy}-${(job || wo || `${srcIdx}x${line}`).replace(/[^A-Za-z0-9]+/g, "-")}`.replace(/-+$/, ""),
          job: job || undefined, wo: wo || undefined, ward, office, fy,
          desc: descClean || "(description not published)",
          contractor: ctr.name,
          sanctionedRs: money(get(r, "sanctioned")),
          paidRs: 0, bills: [],
        };
        works.set(key, w);
      }
      if (!w.contractor && ctr.name) w.contractor = ctr.name;
      w.bills.push({
        id: get(r, "billId") || undefined,
        no: get(r, "billNo") || packedBR.billNo || undefined,
        date,
        billDate: packedBR.paidDate ? packedBR.billDate : undefined,
        rtgs: packedBR.rtgsNo,
        grossRs: gross, netRs: net, deductionRs: money(get(r, "deduction")),
        src: [srcIdx, line],
      });
      w.paidRs += amount;
      loaded++;
    }
    sources[srcIdx].rows = loaded;
    report.push(`  loaded ${loaded} bill rows`);
  }

  // ---- one bill, one count
  // A bill paid in instalments (IFMS "staggered release", several RTGS legs)
  // appears once per leg in the OpenCity files, each row repeating the bill's
  // net amount. Checked against the IFMS archive (bills.csv.zip): the amount on
  // the latest transfer row equals the IFMS net for all 6,047 such bills (the
  // earliest row does for only 5,152). So we keep the latest row as the bill,
  // count it once in the year it was settled, and list every printed row under
  // `legs` so nothing from the source disappears from view.
  const byBill = new Map();
  for (const w of works.values()) for (const b of w.bills) {
    if (!b.id) continue;
    const g = byBill.get(b.id);
    if (g) g.push({ w, b }); else byBill.set(b.id, [{ w, b }]);
  }
  let repeatedRows = 0, repeatedRs = 0, repeatedBills = 0;
  for (const g of byBill.values()) {
    if (g.length < 2) continue;
    g.sort((x, y) => (x.b.date ?? "9").localeCompare(y.b.date ?? "9") || x.b.src[0] - y.b.src[0] || x.b.src[1] - y.b.src[1]);
    const keep = g[g.length - 1];
    keep.b.legs = g.map(({ b }) => ({ date: b.date, rtgs: b.rtgs, netRs: b.netRs ?? b.grossRs, src: b.src }));
    repeatedBills++;
    for (const { w, b } of g.slice(0, -1)) {
      w.bills.splice(w.bills.indexOf(b), 1);
      const amt = b.netRs ?? b.grossRs ?? 0;
      w.paidRs -= amt;
      repeatedRows++;
      repeatedRs += amt;
    }
  }
  if (repeatedRows) {
    warn("bill-repeated-legs", "Bills paid in instalments are printed once per transfer, each row repeating the bill amount; counted once, at the last transfer (see the data desk)");
    report.push(`BILLS repeated across transfers: ${repeatedBills} bills, ${repeatedRows} extra rows, ₹${(repeatedRs / 1e7).toFixed(1)} Cr not double counted`);
  }
  for (const [k, w] of works) if (!w.bills.length) works.delete(k);

  // ---- derive per-work fields and flags
  const list = [...works.values()];
  for (const w of list) {
    w.paidRs = Math.round(w.paidRs);
    w.category = categorise(w.desc);
    const dates = w.bills.map((b) => b.date).filter(Boolean).sort();
    w.firstDate = dates[0];
    w.lastDate = dates[dates.length - 1];
    w.bills.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
    w.flags = [];
    if (w.sanctionedRs && w.paidRs > w.sanctionedRs * 1.001) w.flags.push("paid-exceeds-order");
    const seen = new Set();
    for (const b of w.bills) {
      const k = `${b.date}|${b.netRs ?? b.grossRs}`;
      if (b.date && seen.has(k)) { w.flags.push("identical-bills"); break; }
      seen.add(k);
    }
  }
  list.sort((a, b) => (b.lastDate ?? "").localeCompare(a.lastDate ?? "") || b.paidRs - a.paidRs);

  writeInsights(list, wards, sources);

  const contractors = new Set(list.map((w) => w.contractor).filter(Boolean));
  const meta = {
    builtAt: new Date().toISOString(),
    sources,
    totals: {
      works: list.length,
      bills: list.reduce((s, w) => s + w.bills.length, 0),
      paidRs: list.reduce((s, w) => s + w.paidRs, 0),
      sanctionedRs: list.reduce((s, w) => s + (w.sanctionedRs ?? 0), 0),
      contractors: contractors.size,
      wards: new Set(list.map((w) => w.ward).filter((k) => k !== "common")).size,
    },
    fys: [...new Set(list.map((w) => w.fy))].sort(),
    regimes: [...new Set(wards.map((w) => w.regime))].sort(),
    warnings: [...warnings.values()],
    repeated: { bills: repeatedBills, rows: repeatedRows, rs: Math.round(repeatedRs) },
  };

  writeFileSync(join(OUT, "meta.json"), JSON.stringify(meta, null, 1));
  writeFileSync(join(OUT, "wards.json"), JSON.stringify(wards));
  writeFileSync(join(OUT, "works.json"), JSON.stringify(list));
  const reportPath = process.env.JK_OUT ? join(OUT, "build-report.txt") : join(ROOT, "data", "build-report.txt");
  writeFileSync(reportPath, report.join("\n") + "\n");

  const kb = (f) => Math.round(statSync(join(OUT, f)).size / 1024);
  console.log(report.join("\n"));
  console.log(`\nworks ${meta.totals.works} · bills ${meta.totals.bills} · paid ₹${(meta.totals.paidRs / 1e7).toFixed(1)} Cr · contractors ${meta.totals.contractors} · wards with works ${meta.totals.wards} · boundary wards ${wards.length}`);
  console.log(`warnings: ${meta.warnings.map((w) => `${w.kind}×${w.count}`).join(", ") || "none"}`);
  console.log(`wrote public/data: meta.json ${kb("meta.json")} KB · wards.json ${kb("wards.json")} KB · works.json ${kb("works.json")} KB`);
}

main();
