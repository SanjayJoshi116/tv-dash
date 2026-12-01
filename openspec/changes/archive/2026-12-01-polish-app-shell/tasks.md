## 1. Background refresh

- [x] 1.1 `useTvData`: `refresh()` (keeps data on failure, replaces on success, dedupes concurrent calls, stale / unmount safe), `loadedAt`, `refreshing`; context exposes them
- [x] 1.2 `useTvData.test.ts`: refresh success replaces data + `loadedAt`; failure keeps data, no error; concurrent refresh → one fetch; refetch after refresh still clears on error; refresh after unmount no-op
- [x] 1.3 `utils/relativeTime.ts` + tests (just now / minutes / hours, null)
- [x] 1.4 Header `#refresh-data` (spin, disabled during first load / error, tooltip age, failure message)

## 2. Theme previews

- [x] 2.1 `ThemeSwatch` + `ThemeToggle` `optionRender` (System → resolved theme, Custom → current custom theme), decorative

## 3. Bottom nav + sidebar

- [x] 3.1 `BottomNav`: tapping the current item scrolls `Content` to top (reduced motion → instant), no navigation
- [x] 3.2 `AppLogo` (theme-colored TV mark) in the sidebar header; collapsed items show label tooltips on hover + focus
- [x] 3.3 `NavProgress.test.tsx` (jsdom, memory data router): hidden for fast navigations, shown after 150ms, hidden when the navigation ends, keyed by location (no flicker for a second navigation)

## 4. Tests

- [x] 4.1 e2e `navigation.spec.ts` / new `shell.spec.ts`: Refresh with a changed served CSV → new show appears, URL unchanged, no skeleton; refresh with the CSV route failing → old data stays + message; tooltip "Loaded just now"
- [x] 4.2 e2e `theme.spec.ts`: open the selector → each option has a swatch whose background = that theme's `contentBg`
- [x] 4.3 e2e `mobile-nav.spec.ts`: scrolled Shows → tap Shows → scrollTop 0, URL unchanged, history length unchanged
- [x] 4.4 e2e: collapsed sidebar → focus Statistics item → tooltip "Statistics"; logo is an `svg`, no emoji text

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run e2e:pwa`
- [x] 5.2 `CLAUDE.md` (data flow: `refresh` / `loadedAt`; Sidebar / mobile nav tap-to-top; ThemeToggle previews; Tests), `IDEAS.md` (four ideas → Completed; Component tests done → Completed), `CHANGELOG.md`, `features.txt`, README, version 0.4.63
