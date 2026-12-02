## Context

Three copies of the same timer logic:
- `ShowsPage.handleFiltersChange`: `pendingSaveRef` + `saveTimeoutRef`, 300ms, unmount flush.
- `ThemeContext.setCustom`: `pendingCustom` + `customSaveTimer`, `CUSTOM_SAVE_DELAY_MS`, unmount flush; the cross-tab subscriber skips `customTheme` while `pendingCustom.current` is set.
- `PersonalProvider`: `pendingRef: Map<tvId, timer>`, `NOTES_SAVE_DELAY_MS`, `saveNote(tvId)` reads the latest text from `notesRef`; `flushAll(unloading)` on unmount and `pagehide` — on unload it first writes the pending notes synchronously to `tvdash-notes-pending` (IndexedDB may not finish); `clearAll` cancels everything; both cross-tab paths skip shows in `pendingRef`.

## Goals / Non-Goals

**Goals:** one tested implementation; the two single-value sites gain the `pagehide` flush.

**Non-Goals:** changing delays, storage formats or the notes backend logic (IndexedDB / local / pending key stay in `PersonalProvider`).

## Decisions

- **Pure core `createDebouncer<K>(run: (key: K) => void, delay, timers = { set: setTimeout, clear: clearTimeout })`** → `{ schedule(key), flush(key), flushAll(), cancel(key), cancelAll(), isPending(key), pendingKeys() }`. Keyed internally; the single-value hook uses one constant key. The core stores *keys*, not values — the caller decides what "latest" means (notes read `notesRef`; the single-value hook keeps the latest value itself). Testable with injected timers, no React.
- **`useKeyedDebouncedSave(save: (key) => void, delay, { onPageHide?: (keys) => void })`**: latest `save` / `onPageHide` in refs (inline callbacks don't reset timers); `pagehide` → `onPageHide(pendingKeys())` then `flushAll()`; unmount → `flushAll()`. `PersonalProvider` passes its synchronous pending-key write as `onPageHide`, `saveNote` as `save`, and uses `isPending(tvId)` in both cross-tab guards and `cancelAll()` in `clearAll`.
- **`useDebouncedSave<T>(save: (value: T) => void, delay)`** → `{ schedule(value), flush(), cancel(), isPending() }`, built on the keyed hook with the value in a ref. `ShowsPage` → `schedule(filters)`; `ThemeContext` → `schedule(custom)` and `isPending()` in the subscriber.
- **`pagehide`, not `beforeunload` / `visibilitychange`:** `pagehide` fires on close, reload and bfcache entry and doesn't disable bfcache; `localStorage` writes inside it are synchronous and complete. Same choice the notes already made.
- Alternative — keep three copies and only add `pagehide` listeners: leaves the untested duplication the idea is about; rejected.

## Risks / Trade-offs

- [`pagehide` flush + later unmount flush double-saving] → `flushAll` clears pending keys, so the unmount flush is a no-op.
- [bfcache restore after `pagehide` already saved] → harmless: the saved value equals the current one.
- [Behavior drift in `PersonalProvider`'s subtle paths] → its two existing test files run unchanged; the idb test covers `pagehide` + pending key.
