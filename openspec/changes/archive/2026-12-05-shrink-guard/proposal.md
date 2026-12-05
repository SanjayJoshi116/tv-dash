## Why

A half-written or broken generator save shows up in the dashboard at once, and the saved copy then overwrites the last good text. A background reload that suddenly drops a large share of the library should ask first. 3 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- A refresh, a followed file's re-read or the background check after an instant start whose result has far fewer shows than the current data (≥ 30 % fewer, and at least 10 shows fewer), or many more skipped records, is held: the current data stays, and a notice asks "The new file has 412 shows instead of 590 — load it anyway?" (Load / Keep current).
- While held, the saved copy is not overwritten.
- A file the user opens on purpose, the first load, and "Use the site's data" are never guarded.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `data-freshness`

## Impact

- `tvDataStore.ts` (a hold step before `publish` / `saveSiteCopy` for background origins; `pendingReplace` meta field + `acceptPending` / `rejectPending` actions), `csvResource` hook point, a notice in `AppLayout`.
- Builds on `load-change-diff` (0.4.197) for the counts.
- Tests: store tests (held / accepted / rejected / superseded by a source choice), DOM test, e2e with `TEST_CSV`.
- Docs: README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Shrink guard on a replaced library"), version 0.4.198 (`package.json` → the CLAUDE.md lock-file command).
