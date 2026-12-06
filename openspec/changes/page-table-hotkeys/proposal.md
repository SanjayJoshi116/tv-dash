## Why

The go-to keys are written three times: `SHORTCUTS` (`g d` / `g s` / `g t` with their labels), `GlobalShortcuts`' handlers (`go('/')` …) and `PAGE_SHORTCUTS.showDetail.title`, which repeats a page title. A new page needs edits in all three, and nothing on screen tells a mouse user the keys exist.

## What Changes

- `PAGES` nav rows gain `nav.keys` (`'g d'`, `'g s'`, `'g t'`). The go-to entries of the cheat sheet ("Go to <label>"), their handlers and their order are derived from the table; `SHORTCUTS` keeps only the non-navigation keys.
- `PAGE_SHORTCUTS` is keyed by `PageKey` and loses its `title`: the cheat sheet group is titled from the page row (`title`, from `page-table-parent-title`).
- The desktop sidebar shows each item's key hint ("Shows  G S", muted), also in the collapsed sidebar's tooltip. The bottom nav (touch) shows none.
- A compile-time check keeps a page key from colliding with a global key or another page's key.

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `keyboard-shortcuts`: navigation shortcuts come from the page list (each navigable page has one), and the sidebar shows them.

## Impact

- `src/routes/pages.ts`, `src/constants/shortcuts.ts`, `src/components/GlobalShortcuts.tsx`, `ShortcutsHelp.tsx`, `AppLayout.tsx` (sidebar item label), `ShowDetailPage` (its `Record<…Key>` handler map).
- Depends on `page-table-parent-title` (row titles). Version 0.4.211.
