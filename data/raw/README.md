# data/raw — source files go here

These files are read by `npm run data`. They are not committed (see `.gitignore`); the site records each file's name and SHA-256 instead, and links to where it was published.

## What to download

From OpenCity (https://data.opencity.in/), in your own browser — the portal blocks automated downloads:

1. **Work orders and payments** — the newest release, e.g. "BBMP Work Orders and Payments 2025-26" and/or "2024-25". Download **every CSV** on the dataset page; releases are split by ward regime (198 / 225 / 243 / Common). Keep the original filenames: the pipeline reads the FY and ward regime from them.
2. **Ward boundaries** — "BBMP Ward Map" (198 wards) and the 243-ward map if listed, as GeoJSON or KML. Note: no boundary file is published for the 225-ward regime, so those works appear in lists but not on the map.

## Optional metadata

To record a file's exact source URL, licence or retrieval date, add `data/sources.json`:

```json
{
  "BBMP-Work-Orders-2025-26-198-Wards.csv": {
    "url": "https://data.opencity.in/dataset/...",
    "retrievedAt": "2026-11-28",
    "fy": "2025-26",
    "regime": "198"
  }
}
```

Without it, the pipeline uses the filename and the file's modified date.
