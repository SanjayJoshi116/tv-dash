## Why

The quick switcher (Ctrl / ⌘ K) finds shows, actors and creators, but not the app's own pages or actions: "Statistics › Ratings", "Next theme" or "Refresh data" need the mouse or a shortcut the user has to remember.

## What Changes

- Two new result groups, matched like the others (case- and accent-insensitive, best matches first):
  - **Pages:** every main navigation page, plus each Statistics tab ("Statistics › Ratings"). Page rows are real links (open in a new tab with Ctrl / ⌘-click or middle-click), built with `pageLink`.
  - **Commands:** Next theme, Refresh data, Open a file…, Keyboard shortcuts. Each shows its shortcut key when it has one.
- Rows are derived from `NAV_PAGES`, `CHART_TABS` and a small `COMMANDS` table (label, shortcut from `SHORTCUTS`, action), so a new page, tab or shortcut appears there by itself.
- Order: Pages and Commands come after Shows / Actors / Creators, before "Search all shows for '…'". With an empty field the list stays "Recently watched".
- Open file uses the Data panel's existing file picker path (the store's `openFile` after the picker), with the same toasts.

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `quick-switcher`: grouped results include Pages and Commands; selecting one goes to the page / runs the command.

## Impact

- `src/components/QuickSwitcher.tsx` (+ test), new `src/constants/commands.ts`, `GlobalShortcuts` (command actions shared with the key handlers: next theme, open help), `DataSourceButton` (expose "pick a file" as a callable — `utils/dataSourceEvents.ts` event, like the existing ones).
- Depends on `typed-search-params` (`pageLink`) and `page-table-hotkeys` (shortcut keys per page). Version 0.4.213.
