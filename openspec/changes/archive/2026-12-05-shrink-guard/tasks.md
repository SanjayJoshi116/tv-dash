## 1. Guard

- [x] 1.1 `src/utils/shrinkGuard.ts` (`shouldHold`, constants) + tests (incl. boundaries 30 % / 10 rows / skipped)
- [x] 1.2 Store: `held` slot, `pendingReplace` meta (`META_FIELD`, `TvMetaValue`), `acceptPending` / `rejectPending`; background-only (`openFile` internal flag for `refreshLocal`); saved copy written only on accept; cleared on a source choice
- [x] 1.3 Store tests: held / accepted / rejected (not asked again) / superseded by open or switch / user open never held

## 2. UI

- [x] 2.1 `ReplaceConfirmNotice` in `AppLayout`; DOM test

## 3. Verify & docs

- [x] 3.1 e2e (written, not run yet): refresh against a shrunken served CSV asks, Keep / Load both work (`TEST_CSV`)
- [x] 3.2 (2026-12-05: full test suite, lint, format:check, build and targeted e2e pass) `npm run lint`, `npm run test`, targeted e2e
- [x] 3.3 README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Shrink guard on a replaced library"), version 0.4.198 (`package.json` → the CLAUDE.md lock-file command)
