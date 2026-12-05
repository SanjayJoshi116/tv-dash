## 1. Store

- [x] 1.1 `reuseRows` returns `{ rows, change }` (added / updated / removed, null on first load); update callers + `reuseRows.test.ts` (incl. property: added ∪ kept = next IDs, removed ∩ next = ∅)
- [x] 1.2 `lastChange` in `Fields`, `META_FIELD`, `TvMetaValue`; set in `publish` (empty on unchanged text, `sinceVisit` when replacing the saved copy), cleared on a source choice; store tests

## 2. UI

- [x] 2.1 `describeChange()` in `utils/format.ts` (`countLabel`); refresh + followed-file toasts use it
- [x] 2.2 `NewSinceVisitNotice` in `AppLayout` (up to 5 `<ShowLink>`s, dismiss for the visit); DOM test
- [x] 2.3 `ShowCard` `mark` prop + badge (theme colors); pages pass it; skeletons unchanged (badge inside existing layout)

## 3. Verify & docs

- [x] 3.1 e2e (written, not run yet): refresh after changing the served CSV shows the counts; saved-copy start + changed CSV shows the notice (`TEST_CSV` cases)
- [x] 3.2 (2026-12-05: full test suite, lint, format:check, build and targeted e2e pass) `npm run lint`, `npm run test`, targeted e2e
- [x] 3.3 README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P1 "What changed, per load"), version 0.4.197 (`package.json` → the CLAUDE.md lock-file command)
