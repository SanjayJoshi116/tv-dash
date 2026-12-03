## Why

Numbers use `null` for unknown, but `firstAirDate`, `lastEpisodeAirDate`, `posterUrl`, `tagline` and `overview` use `''`, so consumers mix `!= null` with truthiness (`series.posterUrl && …`), against the CLAUDE.md rule. `firstAirDate` is kind `'string'`, so `'N/A'` reaches consumers; only `formatDate`'s `isIsoDate` keeps it off screen. 3 of 13 changes for `IDEAS.md` → Types; covers P1 "One unknown convention for strings".

## What Changes

- `TvSeries`: `firstAirDate` / `lastEpisodeAirDate`: `IsoDate | null`; `posterUrl`, `tagline`, `overview`: `string | null`.
- New column kinds in `CSV_COLUMNS`: `'date'` (blank / `N/A` / not `YYYY-MM-DD` → `null`) and the existing `'poster'` kind returns `null` instead of `''`. Text fields use `'optString'`.
- Branded `IsoDate = string & { readonly __brand: 'IsoDate' }` (in `types/series.ts`), created only by the parser's date kind (via `isIsoDate`). `formatDate` takes `IsoDate | null`.
- Consumers switch from truthiness to `!= null`; the `checkRow` `bad-date` notice is unchanged (still fires for an unreadable non-blank date; message text untouched).
- No visible change (`skip_specs`): unknown already renders as `'–'` / hidden.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/types/series.ts`, `src/utils/parseSeriesCsv.ts` (column table, `checkRow`), `utils/format.ts` (`formatDate`), `utils/exportData.ts` (null → empty cell), poster components (`ShowCard`, Show Detail hero, `usePosterColor`), Show Detail overview / tagline, search text (`showSearchText` skips null), fixtures (`makeSeries` defaults `null`), `TEST_CSV` unchanged.
- Export round-trip property test must still pass (null ↔ blank cell).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P1 "One unknown convention for strings"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.150 (`package.json` → `npx -y npm@10 install`)
