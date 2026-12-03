## Why

`tvId` is a plain `number`, so `byId.get(index)` or `navigate(`/shows/${someCount}`)` compile. Show Detail parses the route param inline (`Number(id)` plus its own checks), and personal data is keyed by the id's string form. 4 of 13 changes for `IDEAS.md` → Types; covers P2 "Branded `TvId`".

## What Changes

- `type TvId = number & { readonly __brand: 'TvId' }` in `types/series.ts`; `TvSeries.tvId: TvId`.
- Created only by the parser (`kind: 'id'`) and `parseTvId(param: string | undefined): TvId | null` (new, in `utils/tvId.ts`, unit-tested: canonical positive integers only — `'12'` ok; `'012'`, `'1e3'`, `'1.0'`, `' 12'`, `''` → `null`).
- Show Detail and `findShow` use `parseTvId`; `getTvIndex().byId` is `Map<TvId, TvSeries>`; `similarShows`, `watchOrderNeighbors`, `ShowLink`, `openShow` callbacks take `TvId`.
- Personal data keys stay strings (stored format unchanged); `personalKey(id: TvId)` is the one conversion.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `types/series.ts`, `parseSeriesCsv.ts`, new `utils/tvId.ts` (+ test), `tvIndex.ts`, `derive.ts` (`findShow`, `watchOrderNeighbors`), `ShowDetailPage.tsx`, `ShowLink`, `ShowTable`, `QuickSwitcher`, `WatchPicker`, `WatchOrderNav`, `ShowsPage`, personal-data helpers, `series.fixture.ts` (`tvId()` test helper).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P2 "Branded `TvId`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.151 (`package.json` → `npx -y npm@10 install`)
