## Why

For a very large site CSV, nothing renders until the whole file is parsed. Publishing the first rows early would paint the Dashboard / Shows sooner. Today's files parse in milliseconds, so this change is gated on a measurement. 12 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- **Gate first**: measure first paint for a synthetic 50 000-row CSV (demo generator) at 0.4.207. Only if parse-to-paint exceeds ~1 s on the bench machine does the rest proceed; otherwise the change is recorded as measured and rejected (as `runtime-schema` was), and the idea is moved out of IDEAS with the numbers.
- If it proceeds: the store accepts partial results from the chunked parse driver and publishes them as `status: 'ready'` with a `partial: true` meta flag (pages show a "Loading more…" hint; stats / charts wait for the final data); the final publish replaces them (diff / shrink guard compare final data only).
- Depends on `src/workers/` P2 "Stream the file instead of `blob.text()`" (the chunked driver); that work is done here only to the extent the store needs it, or this change waits for it.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`

## Impact

- Bench (`npm run bench`), `parseCsvAsync` partial callbacks, store `publishPartial`, `DataGate` / a partial hint, Statistics waits for final.
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Progressive first paint for a big site CSV", and update the `src/workers/` pointer), version 0.4.208 (`package.json` → the CLAUDE.md lock-file command).
