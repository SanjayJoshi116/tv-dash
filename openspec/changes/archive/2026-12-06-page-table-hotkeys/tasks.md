## 1. Table and derivation

- [x] 1.1 `nav.keys` on the three nav rows; `label: 'Show Detail'` on the Show Detail row
- [x] 1.2 `constants/shortcuts.ts`: `NAV_SHORTCUTS` derived; `SHORTCUTS` loses the go-to entries and gains `group`; `PAGE_SHORTCUTS` keyed by `PageKey` without `title`; uniqueness test
- [x] 1.3 `GlobalShortcuts` handlers from `NAV_SHORTCUTS`; `ShowDetailPage` handler map type follows the new key

## 2. UI

- [x] 2.1 `ShortcutsHelp`: global group order (Mod+k, nav, rest), page groups titled from the row; DOM test
- [x] 2.2 Sidebar hint + `aria-keyshortcuts`, collapsed tooltip; bottom nav unchanged; DOM test

## 3. Verify & docs

- [x] 3.1 lint, `tsc -b`, the touched files' tests; e2e `shortcuts` (or the spec that covers `g` keys) + `shell` — verified 2026-12-06 (0.4.218 targeted unit + e2e incl. `e2e:subpath`; 0.4.219 rerun, lint + `tsc -b` green after the `KeptPage.tsx` lint fix)
- [x] 3.2 README (if user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated"; `CLAUDE.md` ("a nav page's go-to key is its row's `nav.keys`"); `docs/IDEAS.md` (remove P1 "Hotkeys in the page table"); version 0.4.211
