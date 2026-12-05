## Why

`reuseRows` already compares every new row with the previous one by TV ID, then forgets the result. Surfacing it lets the Refresh / followed-file toast say what changed and turns the background check after a start from the saved copy into "new since your last visit". 2 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- Each publish computes `{ added, updated, removed }` (TV IDs) against the previous data; the store exposes the last one in meta as `lastChange` (null for the first load and an unchanged text).
- Refresh and followed-file re-read toasts say "2 shows added, 1 updated, 1 removed" (or "No changes") instead of only "Refreshed".
- After an instant start from the saved copy, a background check that brings changes shows a dismissible "New since your last visit" notice listing the added / updated shows (`<ShowLink>`s); those shows get a "New" / "Updated" badge on cards for the visit.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `data-freshness`

## Impact

- `src/utils/reuseRows.ts` (returns the diff alongside the rows), `tvDataStore.ts` (`publish`, `META_FIELD`, `TvMetaValue` in `useTvDataContext`), `DataSourceButton` / refresh toast, a notice component in `AppLayout`, card badge.
- Tests: `reuseRows.test.ts`, store tests, a DOM test for the notice, e2e case in `data-source` / `real-csv` using `TEST_CSV`.
- Docs: README (user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P1 "What changed, per load"), version 0.4.197 (`package.json` → the CLAUDE.md lock-file command).
