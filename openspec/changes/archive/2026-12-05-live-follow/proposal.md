## Why

A followed file is re-read only when the tab becomes visible, so a dashboard on a second screen never picks up a generator save without a click. 5 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- Where `FileSystemObserver` exists (feature-detected; Chromium), the store observes the followed handle and re-reads on change (debounced), through the same `refreshLocal` path and toast.
- The visibility re-read stays as the fallback (and for browsers without the observer).
- The observer stops on a source choice, on `needs-permission` / `none`, and on `dispose()`.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`

## Impact

- `tvDataStore.ts` (observer lifecycle tied to the epoch + follow state), a small `src/utils/fileObserver.ts` wrapper (feature detection, typed — the API isn't in lib.dom yet), `constants/motion.ts` / timing for the debounce.
- Benefits from `shrink-guard` (0.4.198): a half-written save seen mid-write is held, not shown.
- Tests: store tests with a fake observer; unchanged-mtime events ignored.
- Docs: README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Live follow"), version 0.4.200 (`package.json` → the CLAUDE.md lock-file command).
