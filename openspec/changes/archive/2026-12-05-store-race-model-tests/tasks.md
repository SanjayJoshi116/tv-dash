## 1. Fakes

- [x] 1.1 Move the store test fakes into `src/data/tvDataStore.fixture.ts`; make every async boundary schedulable (`fc.scheduler` wrapper), rows tagged by origin
- [x] 1.2 Update `tvDataStore.test.ts` / `.localQueue.test.ts` to import them (no behavior change; suite green)

## 2. Model test

- [x] 2.1 Commands: start, openFile (with / without handle, bad file), switchToSiteData, refresh, refetch, refreshLocal, reconnect, dispose
- [x] 2.2 `checkInvariants` (the six invariants from design.md); run with `fc.asyncModelRun`, bounded commands, CI run count
- [x] 2.3 Prove it bites: temporarily remove one staleness check (e.g. the `isStale()` in `apply`) and confirm the test fails; restore
- [x] 2.4 Fix any race found, each with a plain regression case in `tvDataStore.test.ts` (or a BUG_BACKLOG entry)

## 3. Verify & docs

- [x] 3.1 (2026-12-05: full test suite, lint, format:check, build and targeted e2e pass) `npm run test`, `npm run lint`, `npm run format:check`; note the model test's wall time
- [x] 3.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P1 "Model-based race tests for the store"), version 0.4.196 (`package.json` → the CLAUDE.md lock-file command)
