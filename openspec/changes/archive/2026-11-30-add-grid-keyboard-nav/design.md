## Context

`ShowGrid` (memo) renders `ShowCard`s (memo, `role="button"`, `tabIndex={0}`, `activateOnKey`) in a CSS grid with `columnCount` from `responsiveColumns(Grid.useBreakpoint())`. Global keys go through `useHotkeys`, which ignores typing targets but not buttons — the grid must `stopPropagation`/`preventDefault` keys it handles so global bindings (none on arrows today) and page scrolling don't fire.

## Goals / Non-Goals

**Goals:** WAI-ARIA-style roving tabindex; pure index math; only 2 cards re-render per move.

**Non-Goals:** crossing pages with arrows (PageDown → next page); arrow keys in Table view (antd Table rows aren't focusable cells; out of scope); type-ahead.

## Decisions

- **`nextIndex(i, key, { count, columns, ctrl })`** pure: Right `min(i+1, count-1)`, Left `max(i-1, 0)`, Down `i+columns < count ? i+columns : i`, Up `i-columns >= 0 ? i-columns : i`, Home row start / `0` with ctrl, End row end (clamped to count-1) / `count-1` with ctrl; other keys → `null` (not handled).
- **State:** `activeIndex` in `ShowGrid`, plus `listKey` = first + last `tvId` + length — when it changes, reset to 0 (compared in render via a `{ key, index }` state object keyed by `listKey`, so no reset effect; avoids the set-state-in-effect issue CLAUDE.md documents).
- **Cards (revised during apply):** `ShowCard` takes `gridIndex` / `tabStop` / `onGridFocus` and renders `data-grid-index`; the grid focuses `[data-grid-index=n]` inside its own container instead of holding forwarded refs (no ref array to keep in sync, `memo` unchanged); `onFocus` from a card sets `activeIndex` (so mouse-click focus is remembered). Grid `onKeyDown` handles keys only when `e.target` is a card (not a nested element), calls `preventDefault()`, focuses `refs[next]` (`focus()` scrolls it into view within `Content`).
- **Semantics:** container `role="group"` `aria-label="Shows"` `aria-describedby` → visually hidden hint "Use arrow keys to move between shows, Enter to open." Cards keep `role="button"` (or the link semantics from `showLinkProps`). `aria-keyshortcuts` not used (non-global).

## Risks / Trade-offs

- [Column count changes on resize while focused] → index stays; next Up/Down uses the new count.
- [Screen-reader virtual cursor ignores roving tabindex] → arrows are handled only in focus mode; reading mode still lists every card.
