## Context

`playwright.screenshots.config.ts` builds the demo to `dist-shots/` (base `/tv-dash/`, demo CSV), serves it with `vite preview` on port 5399 (never reused), one worker, Desktop Chrome, `serviceWorkers: 'block'`, `reducedMotion: 'reduce'`. `e2e/readme.shots.ts` holds `NOW` (the day after `DEMO_TODAY`), the `Shot` type, settled waits (`dashboardSettled`, `chartsSettled`, `showLinksSettled`, the Show Detail overview text) and the six-row README table. The base config's default `testMatch` (`*.spec.ts`) never picks up `*.shots.ts` / `*.visual.ts`. The app scrolls `#app-content`, not the window, so a page screenshot is the first screen.

## Goals / Non-Goals

**Goals:** a deterministic, opt-in comparison of every page's first screen against committed baselines, reusing the screenshots build and waits.

**Non-Goals:** CI (later, with Linux baselines); full-length page captures; a component gallery; Firefox / WebKit; every theme (two defaults cover the light / dark split; theme colors have their own contract tests).

## Decisions

- **Shared `e2e/shots.ts`** (not a test file: no `*.spec` / `*.shots` / `*.visual` suffix) exports `NOW`, `Shot`, the settled waits and `openShot(page, shot)` (clock, viewport, optional settings seed, `goto` with `?theme=`, settled, `document.fonts.ready`). `readme.shots.ts` keeps its six rows and only writes files; `pages.visual.ts` builds its matrix from a page list × viewports × themes.
- **Matrix:** pages `dashboard` (`''`), `shows` (grid), `shows-table` (`seedSettings(page, { showsView: 'table' })` — the view is a setting, not URL), `show-detail` (`shows/101`, Harbor Lights), `stats-overview` / `stats-watchtime` / `stats-ratings` / `stats-people` (`stats?tab=…`); viewports desktop 1440 × 900, phone 390 × 844; themes Default Dark / Light → 32 tests named `<page>-<viewport>-<theme>`.
- **`playwright.visual.config.ts` spreads the screenshots config** (same build, port and browser settings; `testMatch: '*.visual.ts'`), adding `snapshotPathTemplate: 'e2e/__visual__/{arg}-{platform}{ext}'` and `expect.toHaveScreenshot: { maxDiffPixels: 0, animations: 'disabled', caret: 'hide' }`. Zero tolerance because the README shots proved pixel-identical across runs; if a page proves noisy, fix its wait first, then a per-test `maxDiffPixelRatio` with a comment. Running it and `npm run screenshots` at once fails on the strict port (clear error, acceptable).
- **Baselines committed** (vs local-only): a later dependency upgrade is compared against the approved look without first checking out an old commit. Platform suffix keeps another OS from failing on font rendering; it generates its own set.

## Risks / Trade-offs

- [Repo growth: ~32 PNGs, ~2–3 MB per full re-approval] → only re-approve on deliberate visual changes; viewport-only images stay small.
- [Flaky waits (lazy charts, fonts)] → `toHaveScreenshot` already waits for two identical frames; the shared settled waits come from the screenshots suite, which proved stable.
- [Baselines drift unnoticed because the suite is opt-in] → the docs tie it to layout / theme / dependency changes (Claude_History + a `CLAUDE.md` rule pointer next to the skeleton rule, if it fits under 12 KB).
