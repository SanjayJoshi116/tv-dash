## 1. Type and constructors

- [x] 1.1 `types/series.ts` `TvId`; `TvSeries.tvId: TvId`; parser brands at `kind: 'id'`
- [x] 1.2 `utils/tvId.ts` `parseTvId` + tests (canonical / non-canonical / undefined); `personalKey` → not needed: personal data keeps `String(tvId)` inside personal.ts
- [x] 1.3 `series.fixture.ts` `tvId()` helper; lint fence from app code

## 2. Propagate

- [x] 2.1 `tvIndex.ts` `byId: Map<TvId, TvSeries>`; `findShow` via `parseTvId`; `similarShows` / `watchOrderNeighbors`
- [x] 2.2 `ShowLink`, `ShowTable`, `QuickSwitcher`, `WatchPicker`, `WatchOrderNav`, `ShowsPage.openShow`, personal helpers take `TvId`
- [x] 2.3 Show Detail: inline param parsing removed (uses `findShow` / `parseTvId`)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `Claude_History.md`, `IDEAS.md` (remove Types P2 "Branded TvId"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.151 (`package.json` → `npx -y npm@10 install`)
