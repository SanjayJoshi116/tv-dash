## Why

Opening a show from Shows (or Dashboard) unmounts the list; Back remounts it, re-filters, re-sorts and re-renders the grid, then restores the scroll a frame later. With a big library Back is visibly slow and the grid window jumps. React 19.2+ `<Activity>` (the app is on 19.3) can keep the list mounted but hidden.

## What Changes

- While Show Detail is open, the page the user came from (Shows or Dashboard only) stays mounted but hidden. Back shows it again as it was: filters, sort, view, page, the grid window and the scroll position, with no reload or re-filter.
- Only one hidden page at a time, and only for an in-app navigation from that page to Show Detail (a deep link or a reload has nothing to keep). Navigating anywhere else drops it.
- The hidden page's effects are paused (its keyboard shortcuts, URL updates and timers don't run), as `<Activity mode="hidden">` does.
- Show Detail → another show (`[` / `]`, similar shows) keeps the same hidden list.

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `navigation-feedback`: Back from Show Detail returns to the list instantly with its state.

## Impact

- `src/components/AppLayout.tsx` (renders the kept page beside the outlet), new `src/routes/KeptPage.tsx` (the `<Activity>` + `<Routes location={kept}>` pair), `useScrollRestoration` (restore from the kept page, no top-scroll), the router's page element building (`App.tsx`, shared `pageElement(row)`).
- Memory: one extra page tree while Show Detail is open (measured in the bench / Chrome heap snapshot task).
- Depends on `page-table-parent-title` (`matchPage`; Show Detail's parent). Version 0.4.215.
