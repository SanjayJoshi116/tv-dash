## Why

The CSV's row order is the user's watch history, but Show Detail doesn't use it: there's no way to step to the show watched just before or after, and no sense of where a show sits in that history. Stepping through history is a cheap, personal way to browse ("what was I watching around then?"). `IDEAS.md` → Pages P2 ("Prev / Next in watch order").

## What Changes

- Show Detail gets "← Watched before" / "Watched after →" controls naming the neighbouring shows, and a badge "#42 of 159 in watch order" (1 = first watched).
- Keyboard: `[` / `]` step to the previous / next show in watch order on Show Detail, listed in the `?` cheat sheet under a Show Detail group.
- The first show has no "before", the last no "after" (control hidden, key does nothing).

## Capabilities

### New Capabilities
- `watch-order-nav`: neighbours in watch order, position badge, and their keyboard steps.

### Modified Capabilities
- `keyboard-shortcuts`: the cheat sheet also lists page-specific shortcuts (Show Detail's watch-order keys), shown only as applying on that page.

## Impact

- `src/utils/derive.ts`: `watchOrderNeighbors(data, tvId)` → `{ index, total, before, after }`.
- `src/pages/ShowDetailPage.tsx` (controls + badge + `useHotkeys` with `[` / `]`).
- `src/constants/shortcuts.ts` (page-scoped list), `src/components/ShortcutsHelp.tsx` (grouped rendering).
- Links target `/shows/${tvId}` — `tvId` is a validated positive integer, so no CSV text reaches a URL.
- Docs: `CLAUDE.md` (Keyboard shortcuts: page-scoped entries; derive; Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README shortcuts table if present.
