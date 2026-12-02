## Why

The "debounce a save, keep the latest value in a ref, flush it on unmount" pattern — the subtle part CLAUDE.md warns about ("don't just `clearTimeout` in cleanup, that drops the last change") — is hand-written three times: Shows filters (`ShowsPage`, 300ms), the Custom theme (`ThemeContext`, 300ms, plus a "pending" guard against other tabs' writes) and per-show notes (`PersonalProvider`, 500ms per show, flushed on unmount **and `pagehide`**). Only the notes copy survives closing the tab within the delay; the other two lose the last change. None of the three has a focused test of the timer logic. Fifth of nine sequential changes from `IDEAS.md` → Hooks; covers the `useDebouncedSetting` item of P1 "Extract the inlined hooks" (named `useDebouncedSave` — notes aren't settings).

## What Changes

- One debouncer, two hooks: `useDebouncedSave(save, delay)` (one pending value) and `useKeyedDebouncedSave(save, delay)` (one pending save per key, e.g. per show) — each flushes on unmount and on `pagehide`, exposes `isPending`, `flush`, `cancel`.
- `ShowsPage`, `ThemeContext` and `PersonalProvider` use them; their behavior is unchanged except that **Shows filters and the Custom theme are now also saved when the tab is closed or reloaded within the delay**.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `settings-sync`: new requirement — a change still waiting to be saved is saved when the page is closed or reloaded.

## Impact

- New `src/utils/debounce.ts` (pure core, timers injectable) and `src/hooks/useDebouncedSave.ts`; `src/pages/ShowsPage.tsx`, `src/ThemeContext.tsx`, `src/context/PersonalProvider.tsx` shrink.
- Tests: `debounce.test.ts`, `useDebouncedSave.test.ts` (jsdom, fake timers: delay, latest value wins, unmount flush, `pagehide` flush, `cancel`, `isPending`, keyed independence, `pagehide` hook for the synchronous notes copy); existing `ThemeContext.test.tsx`, `PersonalProvider*.test.tsx`, `ShowsPage.test.tsx` keep passing unchanged; e2e `personal.spec.ts` (notes across an immediate navigation) and a new `shows-url` / `custom-theme` check: change then reload at once → kept.
- Docs: `CLAUDE.md` (Debounced saves convention points at the hook), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.83.
