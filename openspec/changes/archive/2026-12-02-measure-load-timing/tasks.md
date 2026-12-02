## 1. Timing helpers

- [x] 1.1 `src/utils/loadTiming.ts`: `startTimer`, `recordMeasure` (clears the previous same-name measure, never throws), `markDataShown` / `markFirstChart` (once per page load), `LoadTiming` type; `loadTiming.test.ts` (recorded with detail, replaced on repeat, once-only milestones, no `performance.measure` → no throw)
- [x] 1.2 `parseCsvAsync(text, createWorker?, onStrategy?)` reports worker vs main thread (incl. the fallback after a worker error); test

## 2. Data source

- [x] 2.1 `useTvDataSource`: time the text step per origin (fetch / IndexedDB read / `file.text()` / demo import) and the parse; record + set `loadTiming` after the stale check only; a 304 → fetch measure only; `markDataShown` on first publish
- [x] 2.2 `loadTiming` in `TvMetaValue` (provider memo), `makeTvMeta` fixture default `null`
- [x] 2.3 `useTvDataSource.test.ts`: network / cache / local / 304 timings, superseded load records nothing (spy on `performance.measure`)

## 3. UI

- [x] 3.1 `markFirstChart()` from `ChartCard` and the Dashboard ratings chart
- [x] 3.2 `RefreshDataButton`: dev-only timing suffix in the tooltip; test with `import.meta.env.DEV` stubbed both ways

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build` (check the production bundle has no timing text), `npm run e2e`; one e2e check in `shell.spec.ts` that `performance.getEntriesByName('tvdash:parse')` has an entry after load — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 4.2 `CLAUDE.md` (load timing names / detail), `IDEAS.md` (remove "Load timing"), `CHANGELOG.md`, `features.txt`, version 0.4.82
