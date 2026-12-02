## Why

Counts in labels still interpolate raw numbers and copy the plural rule in six places (`showCount`, the warning banner's `rows()`, FilterBar's `showsWord` / close-match label, Show Detail's `episode{s}`, `episodesLabel`), so a big library reads "1234 shows" beside a "1,234" tile. Durations disagree too: Top 10 by Watch Time's axis reads "312h" while its tooltip and table read "13d 0h". Third of 12 changes for `IDEAS.md` → Utils; covers P2 "One label policy in `format.ts`".

## What Changes

- `countLabel(n, [one, many])` in `format.ts` (`formatCount` + plural by `n === 1`); every listed site uses it. `episodesLabel` uses `formatCount` for both numbers.
- `formatBytes` (from `dataSourceEvents.ts`) and `formatLoadTiming` (from `loadTiming.ts`) move into `format.ts` (re-export removed; callers updated).
- `formatDurationAxis(mins)` beside `formatDuration`: whole days ("13d") at 24 h or more, else whole hours ("5h"); Top 10 by Watch Time's axis uses it.
- Warning `message` text is untouched (hashed for dismissals); only titles / summaries / labels change.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `number-formatting`: counts inside labels are grouped like other numbers; a watch-time axis uses the same units as its tooltip.

## Impact

- `src/utils/format.ts` (+ test), `derive.ts`, `dataSourceEvents.ts`, `loadTiming.ts`, `CsvWarningBanner.tsx`, `FilterBar.tsx`, `ShowDetailPage.tsx`, `charts/chartTable.tsx`, `milestones.ts` (already uses `formatCount` — switch to `countLabel`).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "One label policy in `format.ts`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.122 (`package.json` → `npx -y npm@10 install`)
