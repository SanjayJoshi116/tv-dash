## Why

The Shows controls work well on desktop but not around it. On a phone, FilterBar stacks five full-width rows before the first card. Screen-reader users get no feedback when a filter changes the result count. A favourite combination ("unstarted Crime rated 8+") has to be rebuilt every time — the URL can be bookmarked, but there's no in-app list of saved views. Browsing the whole library means paging 96 at a time. `IDEAS.md` → Components P2 "Mobile filter drawer", P2 "Live result count", P3 "Saved filter presets", P3 "Virtualized 'show all'", and P2 "Component tests" (FilterBar chip removal).

## What Changes

- Phones (below the `sm` breakpoint): FilterBar shows the search field and a "Filters" button with the active-filter count; the button opens a bottom drawer with every other filter and the sort. Active-filter chips stay visible under the search. Wider screens are unchanged.
- The "N of M shows" count is announced politely to screen readers when it changes.
- Saved views: "Save view" stores the current filters and sort under a name; saved views appear as chips above the results; choosing one applies it (like following a link — Back returns), the chip's close button deletes it. Kept in saved settings; reset clears them.
- Page size "All": shows every matching show on one page. The grid only renders the cards near the visible area, so scrolling the whole library stays smooth; arrow-key navigation reaches every card. The URL carries `size=all`.

## Capabilities

### New Capabilities
- `filter-presets`: saving, listing, applying and deleting named Shows views.

### Modified Capabilities
- `shows-filters`: ADDED "Compact filters on phones", "Result count is announced".
- `shows-url-state`: ADDED "Show all".

## Impact

- `src/components/FilterBar.tsx` (phone layout + drawer, `aria-live` count, Save view), new `src/components/FilterPresets.tsx`, `src/utils/filterPresets.ts` (pure: parse / add / remove / apply), `src/utils/settings.ts` (saved field `filterPresets`), `src/utils/showFilters.ts` (`PageSize = number | 'all'`, `parsePageSize`, codec), `src/pages/ShowsPage.tsx`, `src/components/ShowGrid.tsx` (windowed rendering for "All", focus of off-screen cards), `ShowTable.tsx` (all rows), `ShowsSkeleton` unchanged.
- First `FilterBar` unit test (chip removal).
- No new dependency (windowing is hand-rolled on the existing `Content` scroll container).
- Docs: `CLAUDE.md` (Shows URL state, Shows filtering, localStorage saved fields, Form fields, Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.62.
