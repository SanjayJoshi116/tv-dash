## 1. Rule

- [x] 1.1 `themes.ts`: `SYSTEM_MORE_CONTRAST`; `resolveThemeName(pref, { dark, moreContrast })`; `themes.test.ts` (System × dark × contrast; named themes unaffected)
- [x] 1.2 `customTheme.ts`: `themeForPreference(pref, { dark, moreContrast }, custom)`; Custom unaffected (`customTheme.test.ts`)

## 2. App & boot script

- [x] 2.1 `ThemeContext.tsx` + `ThemeToggle.tsx`: `useMediaQuery('(prefers-contrast: more)')`, pass it through; System option shows "System (High Contrast)" when it applies
- [x] 2.2 `themeBootScript.ts`: `matchMedia('(prefers-contrast: more)')` checked first for System; `themeBootScript.test.ts` all four combinations agree with `resolveThemeName`
- [x] 2.3 Tests stubbing `matchMedia` call `resetBreakpointStores()` where required

## 3. e2e

- [x] 3.1 `theme.spec.ts`: `page.emulateMedia({ contrast: 'more' })` with System → High Contrast painted (also first paint), off → back to Default; a named theme ignores it

## 4. Docs & ship

- [x] 4.1 Verify (targeted): `themes` / `customTheme` / `themeBootScript` / ThemeContext / ThemeToggle tests, e2e `theme.spec` + `theme-override.spec`; lint, `tsc -b`, format check
- [x] 4.2 README (themes line: System follows dark / light and more contrast), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md`, `docs/IDEAS.md` (remove Theme system P3; the section closes once both changes ship; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
