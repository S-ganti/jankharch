# JanKharch — India's Public Money Operating System

> **Know where your tax money goes.**
> An AI-powered citizen transparency platform that traces every public rupee in **Bengaluru** — from budget line to completion certificate — and explains it in plain language.

JanKharch turns opaque government spending into a readable, social-style feed. This is a **standalone MVP** for Bengaluru city: it runs entirely in the browser on ~100 realistic, seeded mock projects — no backend required — so it can be demoed to citizens, officials, journalists and civic-tech accelerators today.

**Live demo:** https://s-ganti.github.io/jankharch/

---

## The money trail

The spending feed is only the first layer. Every project connects the full chain of public accountability:

```
Budget → Approval → Tender → Contractor → Work Order → Payments →
Geo-tagged Progress → Completion Certificate → Audit → Citizen Feedback
```

## Features

- **Landing page** — a map-led Bengaluru front page with a city-spending pulse, accountability lead story and neighbourhood-first call to action.
- **Onboarding** — set your location by GPS, ward number, PIN code or area; the whole app personalises to you.
- **City feed** — an editorial public-spending briefing with sector/status filters, geographic distance, release-vs-progress indicators and plain-language summaries.
- **Project ledger** — an evidence-first record with the full 10-stage money trail, accountability signals, budget composition, agency and contractor context, and source-document previews.
- **Ward map** — a full-screen spatial ledger with project layers, risk-only mode and a focused record inspector.
- **Global search** — one box across projects, departments, contractors, budgets, wards and tender numbers, plus a ⌘K / Ctrl+K command palette.
- **Alerts** — subscribe to new projects, budget approvals, tender publication, payment release, completion and delays.
- **Profile** — saved projects, followed areas, notification and appearance settings.
- **Admin console** — document upload pipeline, AI-extraction review queue, department management, and analytics.

## Design & accessibility

- Civic-newsroom visual system: paper and deep-ink surfaces, saffron wayfinding, editorial Newsreader headlines and compact Manrope data typography.
- Evidence-first hierarchy, restrained square geometry, ledger rules and high-density data without generic dashboard chrome.
- **Dark mode**, **high-contrast mode**, keyboard-first navigation, focus rings, skip links, reduced-motion support.
- Responsive across desktop, tablet and mobile (with a mobile tab bar).

## Tech stack

- **React 18** + **TypeScript**
- **Vite** build tooling
- **Tailwind CSS** design system
- **React Router** (hash routing for static hosting)
- No external map/UI runtime dependencies — the map and icon set are hand-built SVG.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5183
```

Build for production:

```bash
npm run build    # outputs to dist/
npm run preview  # preview the production build
```

## Deployment

Pushing to `main` triggers a GitHub Actions workflow ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) that builds the app and publishes `dist/` to GitHub Pages.

The Vite `base` is set to `/jankharch/` for project-page hosting. If you fork under a different repo name, build with `BASE_PATH=/your-repo/ npm run build`.

---

*All data shown is illustrative demo data, not live government records.*
