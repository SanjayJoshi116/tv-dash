## Context

`PAGE_SHORTCUTS.showDetail.items` (`constants/shortcuts.ts`) holds `[` and `]`; `ShowDetailShortcutKey` is the union of their keys and `WatchOrderNav` declares `Record<ShowDetailShortcutKey, () => void>` so a table entry without a handler fails to compile. `useHotkeys` already skips typing targets (`isTypingTarget`), modifiers and suspended states (open dialogs). The cheat sheet renders page groups from the table. `PersonalCard` holds the Your take controls and receives `entry` / `onChange`; ratings are stored 1–10 (half stars), so whole stars = `2 × n`. Toasts use `message.useMessage()` with a holder per component.

## Goals / Non-Goals

**Goals:** the table stays the one list; each handler map stays compile-time complete for its keys.

**Non-Goals:** half-star keys; clearing the rating by key (the Clear button remains); a Dropped key (by design); global (non-Show-Detail) personal keys.

## Decisions

- **Owner per entry:** each `PAGE_SHORTCUTS.showDetail` item gets `owner: 'watchOrder' | 'yourTake'`; `ShowDetailShortcutKey<O>` = keys of items with that owner. `WatchOrderNav` maps `ShowDetailShortcutKey<'watchOrder'>`, `PersonalCard` maps `ShowDetailShortcutKey<'yourTake'>`. Splitting (vs one map in the page passing callbacks down) keeps each handler next to the state it changes; `types.test.ts` pins that a missing handler for either owner fails to compile.
- **Seven entries:** `f` "Toggle favorite", `1`–`5` "Rate n stars" (one row each: the table's keys are `useHotkeys` keys, a range row would need a second format), `n` "Focus notes".
- **Handlers in `PersonalCard`:** `f` → `onChange({ favorite: !favorite })`; digit → `onChange({ myRating: 2 * n })`; `n` → `notesRef.current?.focus()` when `notesLoaded`. Toasts via the card's own `message.useMessage()` holder (pattern of `copyWithToast`), short duration from `TIMING`; text uses `countLabel`-free fixed phrases ("Rated 4 ★").
- **Typing guard:** once notes has focus, `isTypingTarget` makes every key type normally — covered by the spec's notes scenario and an e2e check.

## Risks / Trade-offs

- [Digits pressed by accident overwrite a rating] → the toast shows the new value; Clear / re-rate are one click; no data is lost beyond the old rating (same as a misclick on the stars).
- [Cheat sheet grows to 9 rows for Show Detail] → still one short group.
