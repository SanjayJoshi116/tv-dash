## 1. Constants

- [x] 1.1 `constants/motion.ts`: `MOTION`, `TIMING`, `transition()`; small test (`transition(x, true) === 'none'`)
- [x] 1.2 Replace transitions in BottomNav, NavProgress, ShowDetailPage tint (and any other `reducedMotion ? 'none'` site: `grep -rn "reducedMotion ? 'none'" src`) with `transition(MOTION.*, reducedMotion)`
- [x] 1.3 Move `FILTERS_SAVE_DELAY_MS`, `CUSTOM_SAVE_DELAY_MS`, `NOTES_SAVE_DELAY_MS`, `NAV_PROGRESS_DELAY_MS`, `LOADING_DELAY_MS`, `REFRESH_ON_VISIBLE_MIN_AGE_MS`, TvDataProvider's 200 ms, useScrollDirection's 800 ms into `TIMING`; update importers + tests
- [x] 1.4 Every `debounce={200}` → `TIMING.chartResizeDebounce`; `eslint.config.js` literal-`debounce` fence

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`
- [x] 2.2 `CLAUDE.md` Motion rule wording (`TIMING.chartResizeDebounce`, `transition()`)
- [x] 2.3 `Claude_History.md` (motion / timing table), `IDEAS.md` (remove Constants P3 "Motion constants" — section then closed), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.146 (`package.json` → `npx -y npm@10 install`)
