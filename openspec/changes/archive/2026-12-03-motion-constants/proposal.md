## Why

Durations and delays are scattered: `0.25s ease` (BottomNav), `0.4s` (Show Detail tint), `width 4s …` + 150 ms delay (NavProgress), `debounce={200}` ×9 (charts), 300 ms filter / custom-theme saves, 500 ms note saves, 200 ms dev CSV reload, 200 ms loading delay, 30 s refresh-on-return age, 800 ms scroll-anchoring guard. Each reduced-motion branch is hand-written (`reducedMotion ? 'none' : …`). 13 of 13 changes for `IDEAS.md` → Constants; covers P3 "Motion constants".

## What Changes

- New `src/constants/motion.ts`: `MOTION` (CSS transitions: `bottomNav`, `detailTint`, `navProgressWidth`) and `TIMING` (ms: `navProgressDelay`, `chartResizeDebounce`, `filtersSave`, `customThemeSave`, `notesSave`, `devCsvReload`, `loadingDelay`, `refreshOnVisibleMinAge`, `scrollAnchorGuard`).
- `transition(MOTION.x, reducedMotion)` helper → `'none'` under reduced motion: the one place that zeroes animation.
- Existing named constants (`FILTERS_SAVE_DELAY_MS`, `CUSTOM_SAVE_DELAY_MS`, `NOTES_SAVE_DELAY_MS`, `NAV_PROGRESS_DELAY_MS`, `LOADING_DELAY_MS`, `REFRESH_ON_VISIBLE_MIN_AGE_MS`) become `TIMING` entries; their importers (tests included) follow.
- `ResponsiveContainer debounce={TIMING.chartResizeDebounce}`; lint fence on a literal `debounce` prop.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `src/constants/motion.ts` (+ test), BottomNav, NavProgress, ShowDetailPage, ChartsSection / chart cards, ShowsPage, ThemeContext, PersonalProvider, TvDataProvider, LoadingState, useRefreshOnVisible, useScrollDirection, `eslint.config.js`. `CHUNK_RELOAD_WINDOW_MS` / `REVOKE_DELAY_MS` stay local (not UI timing).
- `CLAUDE.md` Motion rule: `debounce={200}` → `TIMING.chartResizeDebounce`; transitions via `transition()`.
- Docs: `Claude_History.md` (§ Key Conventions / motion), `IDEAS.md` (remove Constants P3 "Motion constants"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.146 (`package.json` → `npx -y npm@10 install`)
