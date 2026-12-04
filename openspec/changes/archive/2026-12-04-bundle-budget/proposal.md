## Why

antd and recharts dominate the bundle (the main chunk is ~370 kB gzip, `insights` ~107 kB); nothing stops chart code from landing in the Dashboard chunk unnoticed. 8 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- One `rollup-plugin-visualizer` analysis (dev dependency, `npm run analyze`), findings recorded.
- `build.rollupOptions.output.manualChunks`: `vendor-antd`, `vendor-charts` (recharts + d3 deps), `vendor-react`.
- A CI size check (`scripts/bundle-budget.mjs`) reads the built `dist/assets` gzip sizes and fails when a chunk exceeds its budget in `bundle-budget.json`.
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `vite.config.ts`, `package.json`, `package-lock.json`, new `scripts/bundle-budget.mjs`, new `bundle-budget.json`, `.github/workflows/ci.yml`, PWA precache list (chunk names change), `Claude_History.md`.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Bundle budget"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.172 (`package.json` → the CLAUDE.md lock-file command)
