## 1. Shared shots

- [x] 1.1 `e2e/shots.ts`: move `NOW`, `Shot`, the settled waits and an `openShot(page, shot)` from `readme.shots.ts` (optional `settings` seed via `seedSettings`)
- [x] 1.2 `readme.shots.ts` uses it; `npm run screenshots` still writes six images pixel-identical to the committed ones (2026-12-07: `statistics` and `mobile` byte-identical; the other four differ by app changes since — poster initials, rotating Highlights, new-episodes count — and were retaken; two runs byte-identical)

## 2. Visual suite

- [x] 2.1 `playwright.visual.config.ts` (spreads the screenshots config: `testMatch: '*.visual.ts'`, `snapshotPathTemplate` `e2e/__visual__/{arg}-{platform}{ext}`, `toHaveScreenshot` `maxDiffPixels: 0`, `animations: 'disabled'`, `caret: 'hide'`)
- [x] 2.2 `e2e/pages.visual.ts`: 8 pages × desktop / phone × Default Dark / Light = 32 `toHaveScreenshot('<page>-<viewport>-<theme>.png')`
- [x] 2.3 `package.json` `"e2e:visual": "playwright test -c playwright.visual.config.ts"`; then `npx -y npm@11 install`; confirm `npm run e2e --list` count unchanged (no `*.visual.ts`)
- [x] 2.4 Generate baselines (`--update-snapshots`), review all 32 by eye, run twice more with no diff; any flaky page gets a better wait

## 3. Proof & docs

- [x] 3.1 Prove it bites: a temporary 1px padding change on one page fails exactly the affected images; revert
- [x] 3.2 Verify: `npm run e2e:visual` green; `npm run lint` (covers e2e), e2e `tsc`, `npm run format:check`
- [x] 3.3 README (Development / testing commands), `docs/Claude_History.md` (how to approve a change, platform baselines), `CLAUDE.md` Commands line (+ rule pointer if it fits under 12 KB), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` (remove `src/components/` P2 "Visual regression over the demo"; "Last updated"), version bump (`package.json` → `npx -y npm@11 install`)
