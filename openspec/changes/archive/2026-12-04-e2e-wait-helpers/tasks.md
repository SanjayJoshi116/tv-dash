## 1. Helpers

- [x] 1.1 `stableList` / `showCardOrder` / `showCardNames` / `stableBox` in `e2e/fixtures.ts`
- [x] 1.2 `recordOnMutation` + `recorded` in `e2e/fixtures.ts`
- [x] 1.3 Lint rule flagging one-shot reads outside `fixtures.ts`

## 2. Migrate specs

- [x] 2.1 Replace one-shot list / box reads (personal, shows, skeletons, others found by the lint rule)
- [x] 2.2 Replace the three `MutationObserver` init scripts (data-source, skeletons, navigation)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm run build`, full `npm run e2e` (twice — flakes gone)
- [x] 3.2 `BUG_BACKLOG.md` (skeleton layout-shift flake), `Claude_History.md` (E2E helpers); IDEAS also loses P2 "e2e DOM-change recorder helper", `IDEAS.md` (remove Outside `src/` P2 "e2e list reads that wait"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.167 (`package.json` → the CLAUDE.md lock-file command)
