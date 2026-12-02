## 1. Debouncer

- [x] 1.1 `src/utils/debounce.ts` `createDebouncer` + `debounce.test.ts` (injected timers: delay, reschedule resets, `flush` / `flushAll` run once and clear, `cancel` / `cancelAll`, `isPending` / `pendingKeys`, keys independent)
- [x] 1.2 `src/hooks/useDebouncedSave.ts`: `useKeyedDebouncedSave` (latest callbacks in refs, unmount + `pagehide` flush, `onPageHide(keys)` before flushing) and `useDebouncedSave` (latest value); `useDebouncedSave.test.ts` (jsdom, fake timers)

## 2. Call sites

- [x] 2.1 `ShowsPage`: filters saved through `useDebouncedSave` (300ms); remove the refs + unmount effect
- [x] 2.2 `ThemeContext`: `setCustom` through `useDebouncedSave(CUSTOM_SAVE_DELAY_MS)`; the cross-tab subscriber uses `isPending()`; `ThemeContext.test.tsx` unchanged and green
- [x] 2.3 `PersonalProvider`: `useKeyedDebouncedSave(saveNote, NOTES_SAVE_DELAY_MS, { onPageHide })`; both cross-tab guards use `isPending`, `clearAll` uses `cancelAll`; `PersonalProvider.test.tsx` + `.idb.test.tsx` unchanged and green

## 3. e2e

- [x] 3.1 `shows-url.spec.ts`: pick a genre, reload at once (no wait), open `/shows` → filter seeded; `custom-theme.spec.ts`: type an accent, reload at once → kept

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 4.2 `CLAUDE.md` (Debounced saves → the hooks; ThemeContext / PersonalProvider notes updated), `IDEAS.md` (drop the `useDebouncedSetting` bullet), `CHANGELOG.md`, `features.txt`, version 0.4.83
