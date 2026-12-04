## 1. View

- [x] 1.1 `types/series.ts` `TvSeriesView`
- [x] 1.2 `tvIndex.ts`: lazy `views` / `view(show)`; tests (progress clamp / null, state, watchIndex, remainingMinutes)

## 2. Callers

- [x] 2.1 `showFilters.ts` progress sort / filter and Continue Watching ordering read the view
- [x] 2.2 Progress bars (ShowCard, ShowTable, Show Detail), completion charts / insights, watch-order nav (`watchIndex`) read the view
- [x] 2.3 `grep -rn "episodesWatched / " src` → only the view definition (+ tests)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `CLAUDE.md` Shared helpers (progress: `view(s).progress` / `progressOf`), `Claude_History.md`, `IDEAS.md` (remove Types P2 "Enriched series type"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.153 (`package.json` → `npx -y npm@10 install`)
