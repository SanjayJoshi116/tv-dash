## Context

`playwright.subpath.config.ts` already shows the pattern: a separate config whose `webServer` builds to its own `outDir` and runs `vite preview` with a base, never reused. `build:demo` = `build:pages` (base `/tv-dash/`, `copy-404.mjs`) + `write-demo-csv.mjs [outDir]`. E2E tests import `test` / `expect` from `e2e/fixtures.ts`, whose `csv` option intercepts the CSV unless `null`, and whose `theme` option adds `?theme=` to every `goto`. The current images: five at 1440 × 900, `mobile` at 390 × 844. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** one command, same six files, deterministic enough that an unchanged app gives near-identical images; a config the visual-regression idea can extend.
**Non-Goals:** visual regression itself (`toHaveScreenshot` baselines: `src/components/` P2, later); CI; screenshots of every theme.

## Decisions

- **Own config, own build dir**: `playwright.screenshots.config.ts` extends the base config (`testMatch: '*.shots.ts'`, port 5399, 1 worker, no retries), `webServer`: `npx vite build --base=/tv-dash/ --outDir dist-shots && node scripts/write-demo-csv.mjs dist-shots && npx vite preview --outDir dist-shots --base=/tv-dash/ --port 5399 --strictPort`, `reuseExistingServer: false`. Not `npm run build:demo` itself: that writes `dist/`, which a developer may be previewing.
- **The demo build, not `?data=demo` on the dev server**: it is exactly what the public site serves (production chunks, real fetch of the demo `tv_series.csv`), and no dev-only UI (load timings in dev builds) leaks into images.
- **Fixtures**: `test.use({ csv: null })` so the real demo file is served; themes passed per shot (`?theme=default+dark` / `default+light`), never saved. Context options: `reducedMotion: 'reduce'`, `serviceWorkers: 'block'`, viewport per shot; `page.clock.setFixedTime(…)` the day after the demo's anchor date so any relative date text is stable.
- **Settled before the shot**: wait for the page's main content and its charts (a known heading / `.recharts-surface` count via the `stable*` helpers), `document.fonts.ready`, and posters' absence (the demo has none). No `waitForTimeout`.
- **Shots**: `dashboard` `/`, `shows` `/shows`, `show-detail` the Harbor Lights page (path from the app's show route, TV ID 101), `statistics` `/stats`, `theme-light` `/` in Default Light, `mobile` `/` at 390 × 844. `fullPage: false` (the README shows the first screen). Written straight to `docs/screenshots/<name>.png` via `page.screenshot({ path })`.
- **Hooks for visual regression later**: the shot list is a table (`{ name, path, viewport, theme }`), so a later `*.visual.ts` can iterate the same table with `toHaveScreenshot`.

## Risks / Trade-offs

- [Images differ between machines (fonts, GPU)] → acceptable for docs images; they're retaken on one machine and reviewed by eye before committing.
- [A settled-state wait misses a late render] → every wait is on concrete content; a flaky shot shows up when the command is run twice and the images are diffed (task).
- [The build takes ~1 min each run] → it's a rare, local command.
