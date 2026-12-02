## Why

`parseSeriesCsv.test.ts` compares `CSV_COLUMNS` with a hand-copied `FIELDNAMES` list. A column added to `series-search.py` but not to the copy (or the app) passes CI. Ninth of 16 changes for `IDEAS.md` → Utils; covers P2 "Read `FIELDNAMES` from the `.py` file".

## What Changes

- The test reads `series-search.py` (`node:fs`, repo-relative) and extracts the `FIELDNAMES = [ … ]` list with a regex; the hand-copied array is deleted.
- If the block can't be found or parses to an empty list, the test fails with a message saying so (never a silent pass).
- No production change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/parseSeriesCsv.test.ts` only (node environment — no jsdom header in that file).
- Docs: `Claude_History.md` (Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.112.
