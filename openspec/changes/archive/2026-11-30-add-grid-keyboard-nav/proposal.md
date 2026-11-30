## Why

Every Shows card is a Tab stop, so reaching the 20th card (or the pagination after 24 cards) takes 20+ Tab presses, and moving "down a row" isn't possible at all. A roving focus with arrow keys makes the grid one Tab stop that's navigated in two dimensions — the standard pattern for grids of items. `IDEAS.md` → Pages P3 ("Grid keyboard navigation").

## What Changes

- The Shows grid is a single Tab stop. Inside it: ← / → move to the previous / next card, ↑ / ↓ move one row (using the current column count), Home / End go to the row's first / last card, Ctrl+Home / Ctrl+End to the first / last card on the page. Enter / Space still open the focused show.
- Tabbing back into the grid returns to the last focused card; on a new page / filter result, the first card.
- The grid has an accessible label and a hint describing the arrow keys.
- Global shortcuts and the Table view are unaffected.

## Capabilities

### New Capabilities
- `grid-keyboard-nav`: roving focus and key bindings in the Shows grid.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/gridNav.ts` (pure: `nextIndex(index, key, { count, columns, ctrl })`), `src/components/ShowGrid.tsx` (`onKeyDown`, focused index state, refs), `src/components/ShowCard.tsx` (`tabIndex` prop, forwarded ref).
- `CLAUDE.md` Keyboard section: arrow keys live in the grid's own `onKeyDown`, not `useHotkeys` (already stated in IDEAS; now in practice).
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README shortcuts.
