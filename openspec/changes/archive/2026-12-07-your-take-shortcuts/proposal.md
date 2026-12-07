## Why

"Your take" (favorite, own rating, notes) is mouse-only; Show Detail has just `[` / `]` today. Someone going through shows with `[` / `]` to rate them has to reach for the mouse on every page.

## What Changes

- On Show Detail: `f` toggles favorite, `1`–`5` set your rating in whole stars, `n` moves focus to the notes field
- A short toast confirms each change by key ("Favorite on", "Favorite off", "Rated 4 ★"); focusing notes needs none
- No key for Dropped: a stray press would hide the show from Continue Watching without the user noticing
- The keys follow the existing shortcut rules (ignored while typing, with Ctrl / Meta / Alt held, or while a dialog is open) and are listed in the cheat sheet's Show Detail group
- `n` does nothing while notes are still loading (the field is disabled then)

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `keyboard-shortcuts`: "Cheat sheet lists page-specific shortcuts" — the Show Detail group lists the new keys (MODIFIED)
- `personal-data`: new requirement "Your take from the keyboard"

## Impact

- `src/constants/shortcuts.ts`: seven `PAGE_SHORTCUTS.showDetail` entries, each with the component that handles it, so both handler maps stay compile-time paired
- `src/pages/showDetail/WatchOrderNav.tsx` (its map typed to its own keys), `src/pages/showDetail/PersonalCard.tsx` (`useHotkeys` + a `message.useMessage()` holder), notes field ref
- `src/types/types.test.ts` (pairing must / must-not compile); e2e `shortcuts.spec.ts` / `personal.spec.ts`
