#!/usr/bin/env node
// Adds IFMS documents to bills already in the ledger. Runs after build-data.
//
// Source: Vonter/blr-municipal-accounts (ODbL 1.0), a tidy copy of BBMP's IFMS
// Portal and Works Bill Public View: data/raw/bills.csv.zip, payments.csv.zip.
//
// What it does, and does not do:
// - Joins on the IFMS work bill id. No payment rows are added; totals are unchanged.
// - Publishes links to documents on BBMP's own portal, never the documents.
// - Keeps only document types that evidence the work. Identity and financial
//   papers (PAN, GSTIN, licence, cancelled cheque, bank guarantee, invoices) and
//   the unlabelled "Others"/"Additional Documents" types are left out, as are
//   contractor mobile numbers and emails.
//
// Zero dependencies: the zip is read with node's zlib, entry by entry.

import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { streamZipCSV } from "./lib-zipcsv.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = process.env.JK_RAW ?? join(ROOT, "data", "raw");
const OUT = process.env.JK_OUT ?? join(ROOT, "public", "data");
const EV = join(OUT, "evidence");
const ARCHIVES = ["bills.csv.zip", "payments.csv.zip"]; // bills (Public View) first: the publisher's default for work bills
const SOURCE = {
  publisher: "Vonter/blr-municipal-accounts, from BBMP's IFMS Portal and Works Bill Public View",
  url: "https://github.com/Vonter/blr-municipal-accounts",
  license: "ODbL 1.0 (Open Database License); some contents © BBMP",
};
const PORTAL = "https://accounts.bbmp.gov.in/vssIFMS/Files";

// IFMS document type → short code. Anything not listed is not published.
const KEEP = {
  "Estimates": "EST", "AS": "AS", "TS": "TS", "DPR": "DPR",
  "Tender Documents": "TEN", "Agreement": "AGR", "Work Order": "WO", "PMC Work Order": "PMCWO",
  "Schedule B": "SCHB", "Supplementary Schedule B": "SCHB", "Bar / PERT Chart": "PERT",
  "M.B.": "MB", "EE-Check MB": "MB", "Bill Form": "BILL",
  "Photo - Before Work": "P1", "Photo - Work In Progress": "P2", "Photo - After Work": "P3", "AEE Photos": "P2",
  "Quality Certificate": "QC", "Inspection Report": "IR", "PMC": "PMC",
  "Completion Certificate": "CC", "Job Certificate": "JC", "Road History": "RH",
};

const sha256 = (file) => new Promise((ok, fail) => {
  const h = createHash("sha256");
  createReadStream(file).on("data", (d) => h.update(d)).on("end", () => ok(h.digest("hex"))).on("error", fail);
});

/** Link to a document on BBMP's portal, per the publisher's DATA.md. No suffix → no link. */
function docUrl(f) {
  if (f.url) return f.url;
  if (!f.name || f.storage_suffix == null || f.storage_suffix === "") return null;
  return `${PORTAL}${encodeURI(String(f.storage_suffix))}/${encodeURIComponent(String(f.name))}`;
}

// Uploaders sometimes file identity papers under a kept type (a "work order"
// named "... PAN.jpg"). Drop any file whose name carries an identity word.
const IDENTITY = /(^|[^a-z])(pan|pancard|gst|gstin|aadh?aa?r|cheque|chq|passbook|bank|license|licence|kyc|voter|passport|mobile|phone|email)([^a-z]|$)/i;
const looksPersonal = (url) => {
  let name = url.split("/").pop() ?? "";
  try { name = decodeURIComponent(name); } catch { /* keep as is */ }
  return IDENTITY.test(name.replace(/[_\-.%0-9]+/g, " "));
};

// ---------------------------------------------------------------- main
async function main() {
  const present = ARCHIVES.filter((a) => existsSync(join(RAW, a)));
  if (!present.length) { console.log("No IFMS archives in data/raw; skipping."); return; }

  const works = JSON.parse(readFileSync(join(OUT, "works.json"), "utf8"));
  const meta = JSON.parse(readFileSync(join(OUT, "meta.json"), "utf8"));
  const summary = JSON.parse(readFileSync(join(OUT, "summary.json"), "utf8"));
  const cards = JSON.parse(readFileSync(join(OUT, "ward-cards.json"), "utf8"));

  // bill id → the ledger work it belongs to
  const billWork = new Map();
  const billAmt = new Map();
  for (const w of works) for (const b of w.bills) if (b.id) { billWork.set(b.id, w); billAmt.set(b.id, b.netRs ?? b.grossRs); }
  console.log(`ledger bills with an IFMS id: ${billWork.size}`);

  // job → { orders: {woNo: {date, docs}}, heads, funds, bills: {billId: {wo, type, docs}} }
  const jobs = new Map();
  const stats = { recon: { checked: 0, equal: 0, ledgerRs: 0, ifmsRs: 0 }, rows: {}, matched: new Set(), jobMismatch: 0, dropped: {}, kept: {}, noUrl: 0 };
  const sources = [];

  for (const a of present) {
    const path = join(RAW, a);
    let rows = 0, matched = 0;
    await streamZipCSV(path, (o) => {
      rows++;
      const w = billWork.get(o.work_bill_id);
      if (!w) return;
      matched++;
      if (a.startsWith("bills") && !stats.matched.has(o.work_bill_id) && o.net_amount) {
        // Reconcile: the amount the ledger counts for this bill vs the IFMS net.
        const l = billAmt.get(o.work_bill_id), n = Number(o.net_amount);
        if (Number.isFinite(n) && l != null) {
          stats.recon.checked++; stats.recon.ledgerRs += l; stats.recon.ifmsRs += n;
          if (Math.abs(l - n) <= 1) stats.recon.equal++;
        }
      }
      stats.matched.add(o.work_bill_id);
      if (o.job_number && w.job && o.job_number !== w.job) stats.jobMismatch++;
      const job = w.job ?? w.id;
      let J = jobs.get(job);
      if (!J) { J = { orders: {}, heads: new Set(), funds: new Set(), bills: {} }; jobs.set(job, J); }
      if (o.budget_head) J.heads.add(o.budget_head.trim());
      if (o.category) J.funds.add(o.category.replace(/^Corp_/, "").trim());
      const wo = o.work_order_number || "";
      if (wo && !J.orders[wo]) J.orders[wo] = { date: o.work_order_date || undefined, docs: new Map() };
      const B = (J.bills[o.work_bill_id] ??= { wo: wo || undefined, type: o.bill_type || undefined, docs: new Map() });
      let files = [];
      try { files = o.files ? JSON.parse(o.files) : []; } catch { return; }
      for (const f of files) {
        const code = KEEP[f.type];
        if (!code) { stats.dropped[f.type] = (stats.dropped[f.type] ?? 0) + 1; continue; }
        const url = docUrl(f);
        if (!url) { stats.noUrl++; continue; }
        if (looksPersonal(url)) { stats.byName = (stats.byName ?? 0) + 1; continue; }
        stats.kept[code] = (stats.kept[code] ?? 0) + 1;
        // ref -1 = a work-order document, shared by that order's bills
        const target = f.work_bill_reference === "-1" && wo ? J.orders[wo].docs : B.docs;
        if (!target.has(url)) target.set(url, [code, url.startsWith(PORTAL) ? url.slice(PORTAL.length) : url]);
      }
    });
    stats.rows[a] = rows;
    const st = statSync(path);
    sources.push({
      file: a, kind: "evidence", regime: "per row", sha256: await sha256(path), rows: matched, bytes: st.size,
      title: a.startsWith("bills") ? "BBMP works bills with attachments (Works Bill Public View)" : "BBMP payments with attachments (IFMS Portal)",
      publisher: SOURCE.publisher, url: SOURCE.url, license: SOURCE.license,
      retrievedAt: st.mtime.toISOString().slice(0, 10),
    });
    console.log(`${a}: ${rows.toLocaleString("en-IN")} rows, ${matched.toLocaleString("en-IN")} matched to ledger bills`);
  }

  // ---- write per-job evidence, sharded by the first three characters of the job number
  rmSync(EV, { recursive: true, force: true });
  mkdirSync(EV, { recursive: true });
  const shards = new Map();
  for (const [job, J] of jobs) {
    const key = job.slice(0, 3).replace(/[^A-Za-z0-9]/g, "_");
    const out = {
      orders: Object.fromEntries(Object.entries(J.orders).map(([k, v]) => [k, { date: v.date, docs: [...v.docs.values()] }])),
      heads: [...J.heads], funds: [...J.funds],
      bills: Object.fromEntries(Object.entries(J.bills).map(([k, v]) => [k, { wo: v.wo, type: v.type, docs: [...v.docs.values()] }])),
    };
    (shards.get(key) ?? shards.set(key, {}).get(key))[job] = out;
  }
  for (const [key, obj] of shards) writeFileSync(join(EV, `${key}.json`), JSON.stringify(obj));

  // ---- coverage: how many ledger works have each kind of document
  const has = (job, codes) => {
    const J = jobs.get(job);
    if (!J) return false;
    const all = [...Object.values(J.orders).flatMap((o) => [...o.docs.values()]), ...Object.values(J.bills).flatMap((b) => [...b.docs.values()])];
    return all.some(([c]) => codes.includes(c));
  };
  const CHECKS = { approval: ["AS"], technical: ["TS", "EST"], tender: ["TEN"], agreement: ["AGR"], before: ["P1"], during: ["P2"], after: ["P3"], completion: ["CC"], quality: ["QC", "IR"] };
  const cov = (ws) => {
    const linked = ws.filter((w) => jobs.has(w.job ?? w.id));
    const r = { works: ws.length, linked: linked.length };
    for (const [k, codes] of Object.entries(CHECKS)) r[k] = linked.filter((w) => has(w.job ?? w.id, codes)).length;
    r.beforeAndAfter = linked.filter((w) => has(w.job ?? w.id, ["P1"]) && has(w.job ?? w.id, ["P3"])).length;
    return r;
  };
  summary.city.evidence = cov(works);
  const byWard = new Map();
  for (const w of works) if (w.ward !== "common") (byWard.get(w.ward) ?? byWard.set(w.ward, []).get(w.ward)).push(w);
  for (const [k, ws] of byWard) if (cards[k]) cards[k].evidence = cov(ws);

  meta.sources = meta.sources.filter((s) => s.kind !== "evidence").concat(sources);
  meta.evidence = { matchedBills: stats.matched.size, ledgerBills: billWork.size, jobs: jobs.size, jobMismatch: stats.jobMismatch, reconcile: { ...stats.recon, ledgerRs: Math.round(stats.recon.ledgerRs), ifmsRs: Math.round(stats.recon.ifmsRs) }, kept: stats.kept, droppedTypes: stats.dropped, droppedByName: stats.byName ?? 0 };
  writeFileSync(join(OUT, "meta.json"), JSON.stringify(meta, null, 1));
  writeFileSync(join(OUT, "summary.json"), JSON.stringify(summary));
  writeFileSync(join(OUT, "ward-cards.json"), JSON.stringify(cards));

  const kb = readdirSync(EV).reduce((t, f) => t + statSync(join(EV, f)).size, 0) / 1024;
  console.log(`matched ${stats.matched.size.toLocaleString("en-IN")} of ${billWork.size.toLocaleString("en-IN")} ledger bills · ${jobs.size.toLocaleString("en-IN")} jobs · job-number mismatches ${stats.jobMismatch}`);
  console.log(`reconcile vs IFMS net: ${JSON.stringify(stats.recon)}`);
  console.log(`documents kept: ${JSON.stringify(stats.kept)}`);
  console.log(`left out by file name (identity words): ${stats.byName ?? 0}`);
  console.log(`types left out: ${JSON.stringify(stats.dropped)} · without a resolvable link: ${stats.noUrl}`);
  console.log(`coverage: ${JSON.stringify(summary.city.evidence)}`);
  console.log(`wrote public/data/evidence: ${shards.size} files, ${Math.round(kb)} KB`);
}

main().catch((e) => { console.error(e); process.exit(1); });
