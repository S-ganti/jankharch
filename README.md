# JanKharch — Bengaluru public ledger

> **Every rupee, entered in the public ledger.**
> Bengaluru's published work orders and payments, arranged ward by ward, with every figure traced back to the file and line it came from.

JanKharch is a static, browser-only site. It does not hold or invent figures: a zero-dependency script reads published source files, checks them, and writes the dataset the site loads. Where a stage of the money trail is not published, the site says so rather than filling it.

**Live site:** https://s-ganti.github.io/jankharch/

---

## Where the data comes from

| Stage of the money trail | Source | Status |
|---|---|---|
| Work order, payments | BBMP/GBA IFMS releases, compiled by [OpenCity](https://data.opencity.in/) (public domain) | **In the ledger** |
| Ward boundaries | OpenCity ward maps (GeoJSON/KML) | **In the ledger** |
| Budget allocation | GBA corporation budgets 2026-27 (PDF/XLSX) | next to link |
| Tender published / awarded | Karnataka Public Procurement Portal (KPPP) | next to link; no bulk award export |
| Approval, geo-tagged progress, completion | not published in machine-readable form | — |
| Audit | Karnataka State Audit and Accounts Department, CAG | years behind, not itemised |

Full research on every level of government: [docs/data-sources.md](docs/data-sources.md).

## Refreshing the data

OpenCity's portal blocks automated downloads, so the fetch step is manual:

1. Download the newest work-order/payment CSVs and ward boundary files (see [data/raw/README.md](data/raw/README.md)).
2. Put them in `data/raw/`.
3. Run `npm run data`. It writes `public/data/{meta,wards,works}.json` and `data/build-report.txt`.
4. Read the build report: every file's column mapping and every row set aside is listed.
5. Commit `public/data/`; pushing to `main` redeploys the site.

The pipeline ([scripts/build-data.mjs](scripts/build-data.mjs)) detects column names, groups bill instalments by job number, skips summary rows, files office-code wards as city-wide, drops byte-identical duplicate files, fixes boundary files with lat/lon transposed, records the SHA-256 of every input, and keeps a file+line pointer on every bill.

Optional: `data/sources.json` overrides a file's title, URL, licence, FY, regime or retrieval date, keyed by filename.

## What the site does

- **Front page** — totals, latest entries, the ward map, and the ten stages of a public rupee with what is on record today.
- **Ledger** — every work, newest bill first; filter by scope (city / my ward / watched), sector, year, and automated checks. Filters live in the URL.
- **Entry** — one work: facts, payments against the work-order amount, the ten-stage trail, the source file, lines and hash, related works.
- **Map** — ward choropleth of money paid, with a ward panel and a keyboard-accessible ward list.
- **Search** — wards, contractors, job numbers and work descriptions; also Ctrl+K anywhere.
- **Your ward** — by browser location (matched to ward boundaries on the device), ward number, or ward name.
- **Watchlist** — your ward, watched wards, kept entries, and their latest bills. Stored on the device only.
- **Data desk** — source files, hashes, rows set aside, column mappings, coverage of each stage.

⚑ checks are automated patterns (payments above the work-order amount; two bills with the same amount on the same date). They are questions to ask, not findings. Sectors are keyword-based and approximate.

## Design

A modern *bahi-khata* — the red-bound Indian account ledger: handmade-paper and iron-gall-ink palette with one sindoor-red accent, EB Garamond for prose, IBM Plex Mono for figures and labels, a Kannada seal (ಜನ ಖರ್ಚು), double ledger rules and red margin lines. No shadows, gradients or rounded cards.

Accessibility: dark paper, high contrast, keyboard navigation with visible focus, skip link, reduced motion, and a list alternative to the map.

## Run locally

```bash
npm install
npm run data     # build public/data from data/raw
npm run dev      # http://localhost:5183/jankharch/
npm run build    # typecheck + production build
```

## Deployment

Pushing to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml), which builds the site (including the committed `public/data/`) and publishes it to GitHub Pages. The Vite `base` is `/jankharch/`; build with `BASE_PATH=/other/` for another repo name.

---

*Independent and unofficial. Figures are reproduced from published records and should be checked against the source files linked on each entry.*
