## 1. Tables and actions

- [x] 1.1 `constants/commands.ts` (`COMMANDS`) + `useAppCommands()`; `GlobalShortcuts` `t` / `?` call the shared actions
- [x] 1.2 `requestFilePick` event in `dataSourceEvents`; `DataSourceButton` handles it; Refresh shares the button's toast

## 2. Switcher

- [x] 2.1 Pages group (`NAV_PAGES` + Statistics tabs via `pageLink`), real links with the shared modifier rule
- [x] 2.2 Commands group with shortcut hints; Enter / click runs and closes
- [x] 2.3 `QuickSwitcher.test.tsx`: page match, command match, group order, Ctrl-click keeps the switcher

## 3. Verify & docs

- [x] 3.1 lint, `tsc -b`, the touched files' tests; e2e `quick-switcher` (page + command cases) — verified 2026-12-06 (0.4.218 targeted unit + e2e incl. `e2e:subpath`; 0.4.219 rerun, lint + `tsc -b` green after the `KeptPage.tsx` lint fix)
- [x] 3.2 README (if user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated"; README (quick switcher paragraph); `docs/IDEAS.md` (remove P2 "Pages and commands in the quick switcher"); version 0.4.213
