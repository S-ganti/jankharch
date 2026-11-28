# JanKharch — real data sources and what it takes to keep them live

Researched 28 Nov 2026. Every source below was found in a web search this session unless marked **(not verified this session)**. Check each portal directly before building on it; several findings come from news reports or third parties, and those are flagged.

## The honest answer first

There is no single live feed of "every rupee at every level" in India. What exists:

| What | Public? | Freshness |
|---|---|---|
| Aggregate accounts (Union, each state) | Yes | Monthly, about 1 month lag |
| Budgets (Union, state, city) | Yes, mostly PDF | Annual, plus revised estimates |
| Tenders (notice, sometimes award) | Yes, per portal | Daily |
| Project-level work orders + payments | Only for some bodies (Bengaluru city, PMGSY, MGNREGA, panchayats) | Varies |
| Transaction-level treasury payments (PFMS, Khajane-II) | No public bulk access found | — |
| Audit findings | Yes (CAG, state auditor) | 1–3 years behind |

So "real, live, verified" is achievable for **Bengaluru city works** and for **monthly state/Union totals**. Linking a tender to its work order to its payments is the hard part everywhere.

## Sources by level

### 1. Union government
- **Controller General of Accounts (CGA)** — monthly Union accounts and "Accounts at a Glance": [cga.gov.in](https://cga.gov.in/Page/Our-Mandate.aspx), monthly files at [cga.nic.in](https://cga.nic.in/List/Print/News.aspx). Release calendar not confirmed.
- **Union Budget** — Expenditure Budget, Demands for Grants at indiabudget.gov.in **(not verified this session)**.
- **CPPP (Central Public Procurement Portal)** — tenders and award-of-contract (AoC) notices: [eprocure.gov.in annual report](https://eprocure.gov.in/cppp/sites/default/files/eproc/Annualreports/Annual_Report_2023_24.pdf). No official bulk/OCDS export found. AoC pages are reported captcha-protected ([Apify note](https://apify.com/foxlabs/india-government-tenders)) — do not bypass captchas. A 2020 study found only ~4% of tenders could be linked to their award ([RedFlag India](https://giace.org/wp-content/uploads/2020/03/RedFlag_India.pdf)).
- **data.gov.in** — free API key, `api-key` + `resource_id` query params, licensed under GODL (commercial use allowed) ([MeitY brochure](https://data.gov.in/sites/default/files/brochure.pdf), [Wikipedia](https://en.wikipedia.org/wiki/Data.gov.in)). API details came from third-party guides; confirm on the portal.

### 2. Karnataka state
- **Accountant General (A&E), Karnataka — Monthly Key Indicators** PDFs on CAG: e.g. [May 2025](https://cag.gov.in/uploads/state_accounts_report/account-report-MKI-May-2025-0684c05cd77b4a9-32362495.pdf). Unaudited provisional. Newest edition found was May 2025; later ones likely exist.
- **State budget 2026-27** (presented 6 Mar 2026, ₹4,48,004 Cr outlay) — use [PRS summary](https://prsindia.org/budgets/states/Karnataka-budget-analysis-2026-27) to find the official Annual Financial Statement. Official finance-department link not found in search.
- **KPPP (Karnataka Public Procurement Portal)** — all state tenders under the KTPP Act 1999 ([NeGD listing](https://negd.gov.in/isl/Directory/statedata/389)). No bulk award export found. A CAG audit flagged inconsistent data entry ([CAG IT audit](https://cag.gov.in/uploads/icisa_it_reports/768f66b664be6f4edd72ba19ed456f5b.pdf)).
- **Karnataka Progress Portal (CM dashboard)** — cited for "46,033 of ~2.95 lakh tenders awarded" ([Deccan Herald](https://www.deccanherald.com/india/karnataka/only-15-of-2-95-lakh-tenders-awarded-in-state-data-3655098)). Public access level unknown.
- **Khajane-II** (treasury) — exists; no public reports found.

### 3. Bengaluru city (best coverage)
- Governance changed: BBMP replaced by the **Greater Bengaluru Authority + five city corporations** (Central, North, South, East, West) ([Wikipedia](https://en.wikipedia.org/wiki/Bengaluru_Central_City_Corporation)). Budgets 2026-27 presented 27–28 Mar 2026, ~₹20,000 Cr combined (per OpenCity, via [News Minute](https://www.thenewsminute.com/karnataka/gba-budget-2026-how-bengalurus-east-and-central-corporations-plan-to-reshape-the-city)).
- **OpenCity (data.opencity.in)** — the single most useful source:
  - [BBMP Work Orders and Payments 2024-25](https://data.opencity.in/dataset/bbmp-work-orders-and-payments-2024-25/resource/bbmp-work-orders-and-payments-for-243-wards-regime) — split by 198 / 225 / 243 ward regimes, public domain.
  - [BBMP Work Orders by Ward 2013–2022](https://data.opencity.in/dataset/bbmp-work-orders-by-ward-2013-2022).
  - [GBA organisation page](https://data.opencity.in/organization/greater-bengaluru-authority-gba?license_id=other-pd&res_format=PDF&groups=bengaluru) — 2026-27 corporation budgets (PDF/XLSX).
  - OpenCity reports ~₹5,095 Cr of GBA tenders since Oct 2025 ([article](https://opencity.in/gba-elections-in-the-time-of-spvs/), could not be fetched — 403).
- **BBMP IFMS** — all works payments go through it (13 approval levels, job number → work order → bill → RTGS) ([BBMP IT page](https://site.bbmp.gov.in/departmentwebsites/BBMPIT/Integrated%20Finance%20Management%20System%20(IFMS).html)). BBMP once published payment details online ([Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/bbmp-puts-payment-details-718875.html)); current public status under GBA unknown.
- **GBA project dashboard** — announced, public version promised ([Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/gba-working-on-dashboard-to-track-infra-projects-3777232)). Watch for launch.
- **CityFinance.in** (MoHUA + Janaagraha) — audited annual accounts of ULBs, required for 15th Finance Commission grants; 80–95% of ULBs covered ([CAG workshop release](https://cag.gov.in/uploads/PressRelease/PR-CAG-Workshop-PressRelease-18-09-25-068cbf08ea2d2a3-00497472.pdf)). BBMP's audit was years behind ([CAG](https://cag.gov.in/uploads/download_audit_report/2017/Chapter_5_Financial_reporting_in_Urban_Local_Bodies_Karnataka_Report_No_5_of_2017_on_LB.pdf)); 2022-23 audit raised objections on ₹1,820.61 Cr ([Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/bbmp-s-audit-objections-surge-amid-lack-of-elected-body-3500484)).
- Parastatals (BWSSB, BDA, BMRCL) — tenders via KPPP; budgets/annual reports on their sites **(not verified this session)**.

### 4. Panchayats and rural schemes
- **eGramSwaraj** — panchayat plans, work-based expenditure, PFMS-linked vendor payments, public reports without login; assets geo-tagged via mActionSoft ([Panchayati Raj](https://panchayat.gov.in/e-gramswaraj/), [Rajya Sabha answer](https://rsdebate.nic.in/bitstream/123456789/754507/1/PQ_266_04122024_U1052_p340_p340.pdf)).
- **PMGSY OMMAS** (omms.nic.in) — road-wise sanction, progress, receipts and payments ([Lok Sabha answer](https://eparlib.nic.in/bitstream/123456789/991405/1/AU174.pdf)).
- **MGNREGA MIS** (nrega.nic.in) — work-wise expenditure and geo-tagged assets **(not verified this session)**.

### 5. Audit
- **CAG reports** (cag.gov.in) and the **Karnataka State Audit and Accounts Department** — the "Audit" stage of the trail.

### 6. Civil-society aggregators
- **Open Budgets India** (CivicDataLab/CBGA, CKAN, ~18–20k budget documents) — no 2025–26 update found ([CivicDataLab](https://civicdatalab.in/work/publicfinance/obi/)). Treat as historical.
- **CivicDataLab OCDS datasets** — e.g. Himachal health procurement, no longer updated ([OCP registry](https://data.open-contracting.org/en/publication/77)). Proves the format; not a live source.
- Scraped AoC dataset on Hugging Face (~4.9M listings) — provenance and licence unclear; do not use without checking.

## What it takes to keep it live

1. **Scrapers, not APIs.** Almost none of these have an API. One fetcher per source, on a schedule: tenders daily, OpenCity weekly, AG/CGA monthly, budgets yearly. GitHub Actions cron can run these for free on a public repo and commit JSON into the site.
2. **Provenance on every number.** Store source URL, retrieval date, and file hash. "Verified" in JanKharch should mean *traceable to an official document*, not ground-checked. Show that label in the UI.
3. **Linking the trail.** The core problem: tender number → work order (job number) → bills → payments. IDs differ across KPPP, IFMS and budgets. Needs fuzzy matching plus a human review queue (the admin console already has the shape for this).
4. **Geography.** Map works to the new five corporations and their wards; old data uses 198 / 225 / 243 ward regimes. Need ward boundary files for each (OpenCity has a BBMP ward KML).
5. **Document parsing.** Budgets and audits are PDF, often Kannada. Needs OCR plus table extraction, with spot checks.
6. **Gaps by RTI.** Where data is not proactively published (Khajane-II payments, award details), file RTI requests and publish the replies as sources.
7. **Rules.** Respect site terms and robots; never bypass captchas or logins; credit OpenCity and others; GODL for data.gov.in.
8. **Partners.** OpenCity, CivicDataLab and Janaagraha already do much of this. Partnering is faster than re-scraping.

## Recommendation

Ship real data for Bengaluru city first: OpenCity's work-orders-and-payments CSVs plus the five corporations' 2026-27 budgets, joined to ward boundaries, refreshed by a weekly GitHub Actions job. Every project card then shows real budget, contractor, payments and a source link. Add KPPP tenders and AG monthly state totals next; Union and panchayat levels after that.
