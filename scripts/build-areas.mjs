#!/usr/bin/env node
// Unifies the three ward maps into one set of places people know, and writes
// the city-wide analysis.
//
// Bengaluru's payment files use three ward maps (198 wards: the 2015 election
// map; 243 wards: notified 2022; 225 wards: finalised 2023). They are different
// lines, so money cannot be added ward by ward across them. But every ward on
// every map sits inside one assembly constituency (the area that elects an
// MLA): we check this by sampling points inside each ward. So constituencies
// are the common unit: money from all years and all maps adds up there.
//
// Reads public/data/{works,wards,summary,meta}.json and evidence/*.json.
// Writes:
//   areas.json      28 constituency report cards + a place-name index
//   areas-map.json  2023-map ward outlines tagged with their constituency
//   city.json       precomputed figures for the "Bengaluru in detail" page
// and adds a compact constituency table to summary.json (front page).

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.JK_OUT ? resolve(process.env.JK_OUT) : join(ROOT, "public", "data");
const read = (f) => JSON.parse(readFileSync(join(OUT, f), "utf8"));

const ERA = { 198: "2015 ward map", 243: "2022 ward map", 225: "2023 ward map" };
const REF = "225"; // the newest map, which publishes constituency, population and Kannada names
const NEST_OK = 0.9; // share of a ward's sampled area that must fall in one constituency

const DAY = 86400000;
const median = (xs) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);
const waitDays = (b) => (b.billDate && b.date ? Math.round((Date.parse(b.date) - Date.parse(b.billDate)) / DAY) : null);

function inRings(rings, x, y) {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
const bbox = (rings) => {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (const r of rings) for (const [x, y] of r) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
  return [a, b, c, d];
};
/** Points on a grid inside the ward. */
function samples(w, n = 14) {
  const [a, b, c, d] = bbox(w.rings);
  const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = a + ((b - a) * (i + 0.5)) / n, y = c + ((d - c) * (j + 0.5)) / n;
    if (inRings(w.rings, x, y)) out.push([x, y]);
  }
  return out;
}
const centroid = (pts) => [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];

// Douglas–Peucker, for a lighter map file
function simplify(pts, tol) {
  if (pts.length < 5) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    const [x1, y1] = pts[s], [x2, y2] = pts[e];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    let max = 0, idx = -1;
    for (let i = s + 1; i < e; i++) {
      // closed ring (start = end): distance to that point
      const d = len < 1e-12 ? Math.hypot(pts[i][0] - x1, pts[i][1] - y1) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const r5 = (n) => Math.round(n * 1e5) / 1e5;

function main() {
  const works = read("works.json");
  const wards = read("wards.json");
  const summary = read("summary.json");
  const meta = read("meta.json");

  const ref = wards.filter((w) => w.regime === REF && w.ac);
  if (!ref.length) { console.log("No 2023 (225-ward) boundary file with constituencies; skipping areas."); return; }

  // ---- constituencies, from the 2023 map
  const areas = new Map();
  const acOf = (label) => {
    const m = label.match(/^(\d+)\s*·\s*(.+)$/);
    const raw = m ? m[2] : label;
    return { id: m ? m[1] : label, name: raw.replace(/\s*\((sc|st)\)\s*$/i, "").trim(), reserved: /\((sc|st)\)\s*$/i.test(raw) ? raw.match(/\((sc|st)\)/i)[1].toUpperCase() : undefined };
  };
  for (const w of ref) {
    const { id, name, reserved } = acOf(w.ac);
    let a = areas.get(id);
    if (!a) {
      a = { id, name, reserved, mp: w.pc, pop: 0, km2: 0, pts: [], wards: { 225: [], 243: [], 198: [] }, straddle: [] };
      areas.set(id, a);
    }
    a.pop += w.pop ?? 0;
    a.km2 += w.km2 ?? 0;
  }

  // ---- every ward on every map → the constituency that holds it
  const wardArea = {};
  const nest = { 198: [], 243: [], 225: [] };
  const refById = ref.map((w) => ({ w, id: acOf(w.ac).id, box: bbox(w.rings) }));
  const findRef = (x, y) => refById.find((r) => x >= r.box[0] && x <= r.box[1] && y >= r.box[2] && y <= r.box[3] && inRings(r.w.rings, x, y));
  for (const w of wards) {
    const pts = samples(w);
    if (!pts.length) continue;
    let id, share;
    if (w.regime === REF && w.ac) { id = acOf(w.ac).id; share = 1; }
    else {
      const cnt = new Map();
      for (const [x, y] of pts) { const r = findRef(x, y); if (r) cnt.set(r.id, (cnt.get(r.id) ?? 0) + 1); }
      const top = [...cnt.entries()].sort((p, q) => q[1] - p[1])[0];
      if (!top) continue; // outside the 2023 city limits
      id = top[0]; share = top[1] / pts.length;
    }
    wardArea[w.key] = id;
    const a = areas.get(id);
    (a.wards[w.regime] ??= []).push(w.key);
    if (share < NEST_OK) a.straddle.push({ key: w.key, share: Math.round(share * 100) });
    nest[w.regime]?.push(share);
    if (w.regime === REF) a.pts.push(centroid(pts));
  }

  // ---- documents per work (from the IFMS evidence index)
  const evDir = join(OUT, "evidence");
  const docCodes = new Map(); // job → Set(code)
  if (existsSync(evDir)) {
    for (const f of readdirSync(evDir)) {
      const shard = JSON.parse(readFileSync(join(evDir, f), "utf8"));
      for (const [job, J] of Object.entries(shard)) {
        const s = new Set();
        for (const o of Object.values(J.orders)) for (const d of o.docs) s.add(d[0]);
        for (const b of Object.values(J.bills)) for (const d of b.docs) s.add(d[0]);
        docCodes.set(job, s);
      }
    }
  }
  const CHECKS = { approval: ["AS"], technical: ["TS", "EST"], tender: ["TEN"], agreement: ["AGR"], before: ["P1"], during: ["P2"], after: ["P3"], completion: ["CC"], quality: ["QC", "IR"] };
  const coverage = (ws) => {
    const has = (w, codes) => { const s = docCodes.get(w.job ?? w.id); return !!s && codes.some((c) => s.has(c)); };
    const r = { works: ws.length, linked: ws.filter((w) => docCodes.has(w.job ?? w.id)).length };
    for (const [k, codes] of Object.entries(CHECKS)) r[k] = ws.filter((w) => has(w, codes)).length;
    r.beforeAndAfter = ws.filter((w) => has(w, ["P1"]) && has(w, ["P3"])).length;
    return r;
  };

  // ---- labels
  const wardByKey = new Map(wards.map((w) => [w.key, w]));
  const wardLabel = (key) => {
    if (key === "common") return "City-wide";
    const [regime, no] = key.split(":");
    const b = wardByKey.get(key);
    const era = ERA[regime] ?? `${regime}-ward map`;
    return b && b.name !== `Ward ${no}` ? `${b.name} (ward ${no}, ${era})` : `Ward ${no}, ${era}`;
  };
  const short = (w) => ({ id: w.id, desc: w.desc.length > 140 ? w.desc.slice(0, 137) + "…" : w.desc, paidRs: w.paidRs, ward: w.ward, wardLabel: wardLabel(w.ward), contractor: w.contractor, fy: w.fy, category: w.category });

  const fys = summary.fys;
  const areaOfWork = (w) => (w.ward === "common" ? "city" : wardArea[w.ward] ?? "none");

  // ---- constituency cards
  const byArea = new Map();
  for (const w of works) { const k = areaOfWork(w); (byArea.get(k) ?? byArea.set(k, []).get(k)).push(w); }

  const cards = [];
  for (const a of areas.values()) {
    const ws = byArea.get(a.id) ?? [];
    const paidRs = ws.reduce((t, w) => t + w.paidRs, 0);
    const byFy = {};
    for (const w of ws) byFy[w.fy] = (byFy[w.fy] ?? 0) + w.paidRs;
    const cat = new Map();
    for (const w of ws) cat.set(w.category, (cat.get(w.category) ?? 0) + w.paidRs);
    const ctr = new Map();
    for (const w of ws) if (w.contractor) ctr.set(w.contractor, (ctr.get(w.contractor) ?? 0) + w.paidRs);
    const byMap = {};
    for (const w of ws) { const r = w.ward.split(":")[0]; byMap[r] = (byMap[r] ?? 0) + w.paidRs; }
    const waits = ws.flatMap((w) => w.bills.map(waitDays)).filter((d) => d != null && d >= 0);
    const wardMoney = (key) => (byArea.get(a.id) ?? []).filter((w) => w.ward === key).reduce((t, w) => t + w.paidRs, 0);
    const neighbourhoods = a.wards[REF].map((k) => wardByKey.get(k)).sort((p, q) => p.name.localeCompare(q.name)).map((w) => ({ key: w.key, no: w.no, name: w.name, ka: w.ka, pop: w.pop, paidRs: wardMoney(w.key) }));
    const older = ["198", "243"].flatMap((r) => (a.wards[r] ?? []).map((k) => {
      const w = wardByKey.get(k);
      const s = a.straddle.find((x) => x.key === k);
      return { key: k, regime: r, no: w.no, name: w.name, paidRs: wardMoney(k), share: s?.share };
    })).sort((p, q) => p.regime.localeCompare(q.regime) || p.no - q.no);
    const [cx, cy] = a.pts.length ? centroid(a.pts) : [0, 0];
    cards.push({
      id: a.id, name: a.name, reserved: a.reserved, mp: a.mp,
      pop: a.pop, km2: Math.round(a.km2 * 10) / 10,
      paidRs, works: ws.length, bills: ws.reduce((t, w) => t + w.bills.length, 0),
      perPersonRs: a.pop ? Math.round(paidRs / a.pop) : undefined,
      byFy, byMap,
      byCategory: [...cat.entries()].sort((p, q) => q[1] - p[1]).map(([category, rs]) => ({ category, paidRs: rs, share: pct(rs, paidRs) })),
      contractors: [...ctr.entries()].sort((p, q) => q[1] - p[1]).slice(0, 8).map(([name, rs]) => ({ name, paidRs: rs, share: pct(rs, paidRs) })),
      biggest: [...ws].sort((p, q) => q.paidRs - p.paidRs).slice(0, 8).map(short),
      medianWaitDays: median(waits),
      flagged: ws.filter((w) => w.flags.length).length,
      evidence: coverage(ws),
      neighbourhoods, older,
      centre: [r5(cx), r5(cy)],
    });
  }
  const rankBy = (key, field) => {
    [...cards].filter((c) => c[field] != null).sort((p, q) => q[field] - p[field]).forEach((c, i) => { c[key] = i + 1; });
  };
  rankBy("rank", "paidRs");
  rankBy("rankPerPerson", "perPersonRs");
  cards.sort((p, q) => Number(p.id) - Number(q.id));

  // ---- place-name index: every ward name on every map, plus constituency and MP-seat names
  const places = [];
  const seen = new Set();
  const addPlace = (name, area, key, kind) => {
    if (!name || /^Ward \d+$/.test(name)) return;
    const k = `${name.toLowerCase()}|${area}|${kind === "ward" ? key.split(":")[0] : kind}`;
    if (seen.has(k)) return;
    seen.add(k);
    places.push(key ? [name, area, kind, key] : [name, area, kind]);
  };
  for (const c of cards) addPlace(c.name, c.id, undefined, "constituency");
  for (const w of wards) if (wardArea[w.key]) {
    addPlace(w.name, wardArea[w.key], w.key, "ward");
    if (w.ka) addPlace(w.ka, wardArea[w.key], w.key, "ward");
  }

  const unassigned = byArea.get("none") ?? [];
  const nestStats = Object.fromEntries(Object.entries(nest).map(([r, xs]) => [r, { wards: xs.length, inside90: xs.filter((s) => s >= NEST_OK).length, lowest: xs.length ? Math.round(Math.min(...xs) * 100) : null }]));
  const totalPop = cards.reduce((t, c) => t + c.pop, 0);

  writeFileSync(join(OUT, "areas.json"), JSON.stringify({
    builtAt: meta.builtAt, fys, areas: cards, places,
    method: { nest: nestStats, unassignedWorks: unassigned.length, unassignedRs: unassigned.reduce((t, w) => t + w.paidRs, 0), population: totalPop },
  }));

  // ---- map: 2023-map wards, lighter outlines, tagged with their constituency
  const mapWards = ref.map((w) => ({
    key: w.key, no: w.no, name: w.name, area: wardArea[w.key],
    rings: w.rings.map((r) => simplify(r, 0.0004).map(([x, y]) => [r5(x), r5(y)])).filter((r) => r.length > 3),
  }));
  writeFileSync(join(OUT, "areas-map.json"), JSON.stringify(mapWards));

  // ---- city analysis
  const cell = new Map(); // area|fy|cat → [rs, works]
  for (const w of works) {
    const k = `${areaOfWork(w)}|${w.fy}|${w.category}`;
    const c = cell.get(k) ?? [0, 0];
    c[0] += w.paidRs; c[1] += 1;
    cell.set(k, c);
  }
  const matrix = [...cell.entries()].map(([k, [rs, n]]) => [...k.split("|"), rs, n]);

  const bills = works.flatMap((w) => w.bills.map((b) => ({ ...b, fy: w.fy, area: areaOfWork(w) })));
  const month = new Map();
  for (const b of bills) {
    if (!b.date) continue;
    const m = b.date.slice(0, 7);
    const c = month.get(m) ?? { rs: 0, bills: 0 };
    c.rs += b.netRs ?? b.grossRs ?? 0; c.bills++;
    month.set(m, c);
  }
  const monthly = [...month.entries()].sort().map(([m, c]) => ({ m, rs: Math.round(c.rs), bills: c.bills }));
  const marchShare = fys.map((fy) => {
    const y = Number(fy.slice(0, 4));
    const inFy = monthly.filter((x) => x.m >= `${y}-04` && x.m <= `${y + 1}-03`);
    const total = inFy.reduce((t, x) => t + x.rs, 0);
    const march = inFy.filter((x) => x.m === `${y + 1}-03`).reduce((t, x) => t + x.rs, 0);
    return { fy, share: pct(march, total), rs: march, total };
  });

  const SIZES = [[0, 1e5, "under ₹1 lakh"], [1e5, 1e6, "₹1–10 lakh"], [1e6, 1e7, "₹10 lakh–1 crore"], [1e7, 1e8, "₹1–10 crore"], [1e8, Infinity, "over ₹10 crore"]];
  const amt = (b) => b.netRs ?? b.grossRs ?? 0;
  const billSizes = SIZES.map(([lo, hi, label]) => {
    const xs = bills.filter((b) => amt(b) >= lo && amt(b) < hi);
    const rs = xs.reduce((t, b) => t + amt(b), 0);
    return { label, bills: xs.length, rs: Math.round(rs) };
  });

  const WAIT = [[0, 30, "under a month"], [31, 182, "1 to 6 months"], [183, 365, "6 to 12 months"], [366, 730, "1 to 2 years"], [731, Infinity, "over 2 years"]];
  const waitByFy = Object.fromEntries(["all", ...fys].map((fy) => {
    const ds = bills.filter((b) => fy === "all" || b.fy === fy).map(waitDays).filter((d) => d != null && d >= 0);
    return [fy, { bills: ds.length, medianDays: median(ds), buckets: WAIT.map(([lo, hi, label]) => ({ label, bills: ds.filter((d) => d >= lo && d <= hi).length })) }];
  }));

  const payees = new Map();
  for (const w of works) if (w.contractor) payees.set(w.contractor, (payees.get(w.contractor) ?? 0) + w.paidRs);
  const sortedPayees = [...payees.values()].sort((p, q) => q - p);
  const payTotal = works.reduce((t, w) => t + w.paidRs, 0);
  let run = 0;
  const curve = sortedPayees.map((v) => Math.round(((run += v) / payTotal) * 1000) / 10);
  const payeeCurve = { total: sortedPayees.length, cumShare: curve.slice(0, 500), allShare: curve[curve.length - 1] };

  writeFileSync(join(OUT, "city.json"), JSON.stringify({
    builtAt: meta.builtAt, fys, matrix, monthly, marchShare, billSizes, waitByFy, payeeCurve,
    population: totalPop,
  }));

  // ---- compact table for the front page
  summary.city.areas = cards.map((c) => ({ id: c.id, name: c.name, paidRs: c.paidRs, works: c.works, pop: c.pop, perPersonRs: c.perPersonRs }));
  summary.city.areasMethod = { unassignedRs: unassigned.reduce((t, w) => t + w.paidRs, 0), population: totalPop };
  writeFileSync(join(OUT, "summary.json"), JSON.stringify(summary));

  const kb = (f) => Math.round(readFileSync(join(OUT, f)).length / 1024);
  console.log(`areas: ${cards.length} constituencies · population ${totalPop.toLocaleString("en-IN")} · wards inside one constituency (≥90%): ${JSON.stringify(nestStats)}`);
  console.log(`works not placed in a constituency (no boundary): ${unassigned.length} · city-wide: ${(byArea.get("city") ?? []).length}`);
  console.log(`per person: ${[...cards].sort((p, q) => q.perPersonRs - p.perPersonRs).map((c) => `${c.name} ₹${c.perPersonRs}`).join(", ")}`);
  console.log(`wrote areas.json ${kb("areas.json")} KB · areas-map.json ${kb("areas-map.json")} KB · city.json ${kb("city.json")} KB`);
}

main();
