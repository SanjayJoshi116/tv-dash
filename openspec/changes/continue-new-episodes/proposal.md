## Why

When the generator's Refresh All raises a finished show's Total Episodes, the show turns "in progress" again and appears on Continue Watching with no reason given. It looks like a progress bug. Its own dates already explain it: the latest episode aired after the user last watched.

## What Changes

- A Continue Watching entry gets a "New episodes" tag when its Last Episode Air Date is after its Last Watched date (both known; either unknown → no tag)
- The section header says how many in-progress shows have new episodes ("2 with new episodes"), counted over every in-progress show the section could list, not only those shown; nothing when 0
- The entry's accessible name says it has new episodes
- The demo library includes at least one in-progress show with new episodes, so the public demo shows the tag
- A tag, not a new section; not the "New since your last visit" notice (that is rows added to the file). The real library has a Last Watched date on 1 row today, so the tag appears as the generator stamps more rows

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `watch-dates`: new requirement "New episodes on Continue Watching"

## Impact

- `src/utils/progress.ts`: pure `hasNewEpisodes(s)` (+ tests)
- `src/pages/dashboard/ContinueWatching.tsx` (tag, header count, `ariaLabel`), `src/pages/DashboardPage.tsx` (the count over the unsliced in-progress list)
- `src/demo/demoLibrary.ts` (+ `demoLibrary.test.ts` / `demoCsv.test.ts` pins); README screenshots retaken if the Dashboard changes
- e2e `dashboard.spec.ts` with a `TEST_CSV` row (Last Watched before Last Episode Air Date)
