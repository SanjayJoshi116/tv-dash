## Why

A few rough edges in the app shell. While `series-search.py` appends rows in another window, picking them up needs a full page reload, and nothing says how old the loaded data is. The theme selector lists nine options with no hint of what each looks like. On phones, tapping the already-active bottom-nav item does nothing, where mobile apps scroll back to the top. The collapsed sidebar shows a 📺 emoji that renders differently on every OS. `IDEAS.md` → Components P2 "Header data controls", P2 "Theme previews in `ThemeToggle`", P2 "Tap active tab = scroll to top (`BottomNav`)", P3 "Collapsed sidebar tooltips + logo", and P2 "Component tests" (`NavProgress`).

## What Changes

- Header "Refresh data" button: reloads the CSV in the background — the current page stays as it is while loading, the new data replaces it on success, and a failure shows a short message while keeping the current data. Its tooltip says when the data was loaded ("Loaded 2 min ago").
- Theme selector options show a small preview of each theme: its background with four of its chart colors. Custom previews the current accent palette.
- Bottom nav: tapping the item for the current page scrolls the page back to the top (instantly under reduced motion).
- Sidebar: the 📺 emoji becomes the app's own TV logo (the favicon artwork, in theme colors); collapsed sidebar items show their label as a tooltip on hover and keyboard focus.

## Capabilities

### New Capabilities
- `app-shell-controls`: header data refresh, theme previews in the selector, bottom-nav tap-to-top, sidebar logo and collapsed labels.

### Modified Capabilities
<!-- none -->

## Impact

- `src/hooks/useTvData.ts` (`refresh()` background reload + `loadedAt`), `src/context/TvDataContext.tsx` (exposes them), `src/components/AppLayout.tsx` (header Refresh button, logo, menu tooltips), new `src/components/AppLogo.tsx`, `src/components/ThemeToggle.tsx` (option previews), `src/components/BottomNav.tsx` (tap-to-top), new `src/utils/relativeTime.ts`.
- First `NavProgress` unit test (delay, location-keyed visibility).
- Docs: `CLAUDE.md` (data flow: `refresh` vs `refetch`; Sidebar / mobile nav; theme selector; Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.63.
