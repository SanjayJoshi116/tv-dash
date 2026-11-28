## 1. Data

- [x] 1.1 `derive.ts`: `watchOrderNeighbors(data, tvId)`
- [x] 1.2 Tests: first / middle / last / single-row / unknown id

## 2. Shortcuts plumbing

- [x] 2.1 `constants/shortcuts.ts`: `PAGE_SHORTCUTS.showDetail` + key type
- [x] 2.2 Help-open module store (`useShortcutsHelpOpen`), set by `GlobalShortcuts`; unit test (subscribe / set / unsubscribe)
- [x] 2.3 `ShortcutsHelp.tsx`: global group + page groups

## 3. Show Detail

- [x] 3.1 Before / after links (names, prefetch on hover / focus), position badge
- [x] 3.2 `useHotkeys({ '[': …, ']': … }, { enabled: !helpOpen })` via `PAGE_SHORTCUTS` map

## 4. Tests

- [x] 4.1 e2e (`shortcuts` + `show-detail`): badge text; first show has no "before"; `]` → next show, same DOM node, top; `[` at first does nothing; `]` on Shows does nothing; `]` typed in a focused input does nothing; cheat sheet shows the Show Detail group and `]` is off while it's open

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 5.2 `CLAUDE.md` (Keyboard shortcuts: page-scoped list + help-open store; derive; Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, README, version bump
