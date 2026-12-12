## Why

The Dashboard's Continue Watching and Not Started lists leave dropped shows out, but their "View all" links open Shows filtered only by progress, so the full list brings the dropped shows back. A card and its own "View all" disagree, and the user sees shows they chose to hide. The Shows page has no way to say "not dropped", so the links can't ask for it.

## What Changes

- The Shows "Mine" filter gains a fourth option, **Not dropped**: every show the user hasn't marked dropped, including shows with no personal entry.
- Continue Watching's "View all" opens Shows filtered to In progress + Not dropped; Not Started's opens Not started + Not dropped. The "Not dropped" chip shows, so one click removes it.
- Like the other Mine values, "Not dropped" goes in the URL, saved views and the filter count.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `personal-data`: "Mine filter on Shows" gains the Not dropped option.
- `shows-filters`: "Dashboard 'View all' opens the matching list" now lists the same shows as the cards (dropped shows left out).

## Impact

- Code: `types/personal.ts` (`MineFilter`), `utils/personal.ts` (`matchesMine`, `MINE_FILTERS`), `constants/labels.ts` (`MINE_LABELS`), `utils/showFilters.ts` (the filter when personal data isn't loaded), `pages/dashboard/ContinueWatching.tsx`, `pages/dashboard/NotStartedList.tsx`.
- URL: a new accepted `mine=notDropped` value. Older URLs and saved views are unchanged; an older build seeing `notDropped` falls back to inactive (existing rule).
- Tests: `personal.test.ts`, `showFilters` tests, the two Dashboard section tests, e2e `personal` / `dashboard` (View all).
