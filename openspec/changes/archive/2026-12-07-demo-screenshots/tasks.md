## 1. Setup

- [x] 1.1 `playwright.screenshots.config.ts` (extends the base config: `testMatch: '*.shots.ts'`, port 5399, 1 worker, no retries, `webServer` building `dist-shots` with the demo library + `vite preview --base=/tv-dash/`, never reused); `.gitignore` `dist-shots/`
- [x] 1.2 `package.json`: `"screenshots": "playwright test -c playwright.screenshots.config.ts"`; then the CLAUDE.md lock-file command
- [x] 1.3 Confirm `npm run e2e` does not pick up `*.shots.ts` (listed test count unchanged)

## 2. Shots

- [x] 2.1 `e2e/readme.shots.ts`: `test` / `expect` from `e2e/fixtures.ts`, `test.use({ csv: null })`, `reducedMotion: 'reduce'`, `serviceWorkers: 'block'`, fixed clock; the shot table (dashboard, shows, show-detail = Harbor Lights, statistics, theme-light, mobile) with viewport + theme per row
- [x] 2.2 Per shot: wait for concrete settled content (headings, chart surfaces via `stable*`), `document.fonts.ready`; `page.screenshot({ path: 'docs/screenshots/<name>.png' })`
- [x] 2.3 Run twice; diff the images (byte or pixel) — any shot that differs gets a better wait

## 3. Images & docs

- [x] 3.1 Replace the six `docs/screenshots/*.png`; review each by eye (sizes 1440 × 900, mobile 390 × 844)
- [x] 3.2 Verify: `npm run screenshots`; `npm run lint` (covers e2e); `npm run format:check`
- [x] 3.3 README "Screenshots": how they're made (`npm run screenshots`, from the demo build); `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P2 "Screenshots from the demo" — the `src/demo/` section closes; `src/components/` P2 "Visual regression over the demo" points to this config and shot table), version 0.4.225 (`package.json` → the CLAUDE.md lock-file command)
