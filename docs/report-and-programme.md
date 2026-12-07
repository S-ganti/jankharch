# JanKharch: from public ledger to public repository

Written 7 December 2026. Covers three things:
- what The ECI Project (labs.s1d.me/the-eci-project) does and what JanKharch should take from it;
- the design of the photo-to-complaint flow;
- how the site should be built and presented for a funded programme.

The facts about ECI come from its public page as read on 7 Dec 2026. Facts about the grievance channels are marked where they could not be verified.

---

## 1. The ECI Project, read closely

**What it is.** The Election Commission publishes voter rolls as lakhs of PDFs, one per polling booth. s1d labs downloads every PDF, reads each one into a table, and publishes the tables free.

### The levers of data it has consolidated

- **Volume.**
  - 443.14 crore rows from 156 voter lists.
  - 38.6 lakh PDFs downloaded.
  - Five roll types: Lok Sabha 2024, Revision 2025, the SIR draft, the SIR final, and the Draft roll 2027.
- **Comparison over time.** The value is in the difference between rolls, not in any one roll: "before the SIR" against "after the SIR".
  - Uttar Pradesh: 15.36 cr → 12.56 cr (draft) → 13.41 cr (final).
  - Lucknow city seats lost 30–37% of names between the 2024 roll and the SIR draft.
- **Geography.** About 9 lakh polling booths are plotted as dots (from ECI's 2017 booth list), so the reader can see where names were removed.
- **Linkage without exposure.**
  - Names, relatives' names, EPIC numbers and house numbers are replaced with stable hashes.
  - Because the codes are stable, one person can be followed across rolls, and a household can be seen as a household, without any name being shown.
  - Researchers can request the full data with names, and each request is vetted by hand.
- **Counting the publisher's own gaps.** They list 5,219 PDF parts as likely missing and count at least 31,055 requests made to ECI for them. The missing data is published as a CSV.

### How it is presented

1. **One large number at the top**, animated like a counter. Beside it are the last-updated time and two usage counts: 68,893 views and 27.91 TB downloaded.
2. **Two actions:** "See what changed" and "Download the data".
3. **The why, told as a scrolling story.**
   - "Your most important right… your name on the roll."
   - A mock roll entry gets stamped DELETED, with the stamp's letter codes explained.
4. **One worked example in depth** (Uttar Pradesh, then Lucknow), with every figure shown three ways: crore, exact count, and percent.
5. **A progress grid by state and roll** ("our goal is to turn every list green").
   - Each cell has a status: released, released with a note, known problems, downloading, not published by ECI, not started.
   - The grid is a public promise and a progress report in one.
6. **Downloads with notes and warnings.**
   - Each file is colour-coded: ready, has a note, or has known problems.
   - Totals are given: 157 files, 113.2 GB.
   - The format is Parquet.
7. **Method, written plainly.**
   - "All counts are ours."
   - AI models checked a sample of entries against the printed rolls.
   - "Before you publish a name… look at the ECI PDF."
   - "This is not an official ECI product."
8. **Paper and Night themes**, a typewriter face for data, and a Devanagari title. It looks like a document rather than an app.

### Why funders back it

- It turns an unusable public record into infrastructure that others build on: journalists, researchers, courts.
- Its progress is measurable: rows, PDFs, states turned green, downloads.
- It is careful with harm: hashing, vetted access for names, caveats on every number.
- It is neutral. It counts and does not accuse.

---

## 2. What JanKharch should take from it

| ECI does | JanKharch equivalent |
|---|---|
| A single large number, an update time and usage counts | ₹ recorded as paid, works, and bills, with the compile date. Add view and download counts only when they are real (needs a counter, see §4). |
| "Turn every list green" grid | **The money-trail grid:** the ten stages in rows and the source for each in columns (OpenCity, IFMS, KPPP, budget books, CAG, grievance CSVs). Each cell shows: linked / partly linked / not published / not started. The research for this grid already exists (stage-by-stage source notes, Dec 2026). |
| Counting the publisher's gaps | Count what BBMP/GBA does *not* publish: works with no work-order amount, bills with no payment date, wards with no boundary file. Publish the list, and log RTI and portal requests made for it. |
| Downloads with notes | A download page with `works.csv`, `bills.csv` and `wards.geojson`. Each file gets a note, a SHA-256 hash and its source line. |
| Hashing people | Contractor names are published by the city, so keep them. Phone numbers are already stripped. Never publish citizen reporters' names or faces (§3). |
| One worked example in depth | One ward, or one job (e.g. 003-22-000016), traced through every stage that has a document: IFMS progress photos, completion report, bill. |
| "Not an official product" | Already in the header strip. Keep it. |

---

## 3. The photo-to-complaint flow

### What the citizen does

1. They photograph the problem: a blocked drain, a pothole, a dead streetlight.
2. JanKharch reads the photo's GPS position and the time it was taken, **on the phone**.
3. The position is matched against the published ward boundaries. This gives the ward on each ward map, and the assembly constituency where the boundary file publishes it.
4. The citizen picks what is wrong. JanKharch lists the public works of that kind recorded in that ward, with job number, contractor and amounts.
5. JanKharch writes the complaint text and saves a copy of the photo with all metadata removed.
6. The citizen files it on the city's official channel, under their own name.

**A prototype is built** at `#/report`, and it is all client-side: nothing is uploaded. It was tested with a JPEG carrying GPS in Yelahanka. The result was Ward 1 · Kempegowda (243-ward map) and Ward 1 (198-ward map), and it listed the ward's drain works.

### Where the data can and cannot support the promise

- **Location to ward: yes.** The boundary files are published.
- **Location to assembly constituency: partly.** Only the 2023 225-ward map publishes it (`assembly_constituency_name_en`). That map is in `data/raw` but not yet compiled. The pipeline now reads the field when it is.
- **Location to the exact work, builder or contractor: not yet, and the site must not claim it.**
  - Payment records are published **per ward**, not per street.
  - So the honest result is "works of this kind recorded in this ward", labelled as such.
  - Naming one contractor as responsible for one pothole would be an accusation the data cannot support. It is also a defamation risk.
- **What would make site-level matching possible:**
  - IFMS progress photos carry GPS coordinates **printed on the image** (seen for job 003-22-000016). Reading those coordinates with OCR would place some works on the map at a point.
  - The caveat from that research applies: printed coordinates are not verified metadata. One "after" photo showed a room interior although its caption said compound wall.
  - Any match must say "near a work recorded at …", never "this contractor's work".
- **Photo metadata is often missing.**
  - WhatsApp and most chat apps strip GPS.
  - iPhones can share photos without location.
  - HEIC files are not parsed by the prototype.
  - The fallback is the phone's current position, taken while standing at the spot. Later, a draggable pin on a map.

### The filing step

- **There is no public API for Bengaluru's grievance system.**
  - Sahaaya 2.0 is the current channel.
  - The GBA has announced a unified platform ("Sahaaya Plus", and separately Sahaaya 3.0) that is not yet live, according to 2025–26 news reports.
- **JanKharch should not submit complaints automatically on a citizen's behalf** to a government portal. That would mean scraping forms, OTPs and CAPTCHAs, and it would make JanKharch the complainant rather than the citizen. Instead:
  - **Now:** prepare the complaint and hand it to the citizen to file. The citizen records the complaint ID back in JanKharch.
  - **Funded:** seek a formal integration with the GBA's unified grievance platform: an MoU and an API or bulk intake. This is the single most valuable milestone for a funder.
- **The official links are not yet verified.** The official sites (site.bbmp.gov.in, gba.karnataka.gov.in) did not load from here, and bbmp.sahaaya.in served a certificate for a different domain. The Play listing "Namma Bengaluru (Sahaaya 2.0)" (`com.nammabengaluruNew.org`) was seen but its publisher is not verified. `OFFICIAL_CHANNELS` in `src/pages/Report.tsx` stays empty until someone checks the links on the official sites.

---

## 4. Building it as a funded programme

### Phase 0: shipped or ready (static, GitHub Pages)
- The ledger, map, entry pages and data desk.
- The report prototype: all on the device, no accounts, no storage.

### Phase 1: a public repository of reports (needs a backend)
- **Intake.** A photo is uploaded only after the citizen confirms. The server stores a re-encoded copy without metadata, plus the position rounded to about 10 m.
- **Privacy.**
  - Faces and number plates are blurred before anything is public.
  - The reporter's identity is never public.
  - Reports are published by ward and street, not by person.
- **Moderation and dedupe.** Reports within about 25 m and with the same issue type merge into one case, with a count of reporters.
- **Lifecycle.**
  - The citizen pastes the official complaint ID.
  - JanKharch tracks the stages: open → official ID recorded → marked resolved by the city → confirmed fixed by a follow-up photo.
  - "Marked resolved but not fixed" becomes a measurable, public number. This is the gap citizens already complain about in Sahaaya.
- **A suggested stack.** Postgres with PostGIS (ward lookup, nearest-work queries), object storage for photos, and a small API. A managed provider keeps the operating cost low. This needs accounts and keys, and the choice is yours.

### Phase 2: linking evidence
- Place works at a point using the printed coordinates in IFMS photos, with every match labelled.
- Link the trail stages: KPPP tender and award, budget-head context, completion reports, and CAG reports at municipality level.
- Use the OpenCity grievance CSVs (2020 to June 2025) as ward-level context, since they have no work-order key.

### Phase 3: official integration and accountability
- Integrate with the GBA unified grievance platform.
- Publish ward and constituency scorecards: complaints, time to resolve, share reopened, and spending recorded on the same kind of work.
- Publish the data openly, as ECI does: CSV and Parquet downloads with notes and hashes.

### What the site should show a funder (real numbers only)

- **The front page:**
  - the large figure (₹ recorded as paid) and the compile date;
  - the money-trail grid, turning green as stages are linked;
  - "Report a broken drain or road" next to "Find my ward" (built).
- **A programme page:**
  - the mission;
  - the method and its limits;
  - governance: neutral, with checks worded as questions; a corrections policy; no political affiliation;
  - the funders and an ask, named once they agree to be named;
  - the team.
- **Impact counters, only once they are measured:**
  - reports filed;
  - official complaint IDs recorded;
  - cases confirmed fixed;
  - median days to fix;
  - downloads.
  - Do not show placeholder numbers.
- **A data page:**
  - every file, with its hash, note, licence and source;
  - the "gaps in what the city publishes" list.

### Risks to plan for

- **Defamation.** Never say a contractor caused a defect. Matches are ward-level and worded as questions.
- **Privacy.** Strip metadata. Blur faces and plates. Keep reporter identities private. Retain photos only for a set period.
- **Abuse.** Fake or repeated reports. Mitigate with rate limits, dedupe, and a moderation queue.
- **Platform terms.** Do not automate a government portal without permission.
- **Data freshness.** OpenCity releases come yearly. IFMS is the live source but is per-bill and has no bulk export.

---

## 5. Decisions needed

1. **Verify the official channels.** Open the GBA and Sahaaya pages in your own browser and confirm the links and numbers. Only then do they go into `OFFICIAL_CHANNELS`.
2. **Approve a backend (Phase 1).** This means choosing a provider and creating accounts. Nothing is stored until then.
3. **Compile the 2022–25 files and the 225-ward map** that are now in `data/raw`. This brings in the constituency for that ward map.
4. **The funding narrative:** who the funder is, and what the first milestone is. My recommendation is a Phase 1 pilot in one constituency, with the "marked resolved vs confirmed fixed" number as the headline result.
