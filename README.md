# Athena dashboard prototype

Two views of Athena, the open-source, human-led health data platform: **Patient follow-up alerts** (hospital staff, benevolence) and **Regional equity** (health authorities, universalism). Design direction and tokens are in [DESIGN.md](DESIGN.md).

All data is fictional and seeded: names, IDs, hospitals and the Norvane Region are invented.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
```

## Build

```bash
npm run build      # static site in dist/, relative paths, no backend
npm run preview
```

## Deploy

- **GitHub Pages**: push to `main`, then in Settings → Pages set Source to "GitHub Actions". The workflow in `.github/workflows/pages.yml` builds and publishes `dist/`.
- **Vercel**: import the repo. Vercel detects Vite (build `npm run build`, output `dist`). No settings needed. Routing uses `#/alerts` and `#/equity`, so no rewrites either.

## Data and screenshots

```bash
npm run data       # regenerate src/data/*.json and the map geometry from the seed
npm run build && npm run shots   # 1440x900 PNGs into screenshots/ (Playwright)
```

The first `npm run shots` may need `npx playwright install chromium`.
