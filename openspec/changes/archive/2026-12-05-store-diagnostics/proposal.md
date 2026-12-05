## Why

Store bugs are timing bugs, and a bug report today carries none of the timing. A small transition log plus "Copy diagnostics" makes reports useful without exposing library contents. 11 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- The store keeps a ring buffer (last 50) of transitions: epoch number, action, outcome, duration, source kind / phase, sizes.
- Dev builds, or any build with `?debug=store`, log transitions to the console.
- The Data panel gets "Copy diagnostics": app version, browser, source, load timings and the ring buffer as text — never row contents, file names reduced to an extension, no TV IDs.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `load-timing`

## Impact

- `src/data/storeLog.ts` (ring buffer, redaction), hooks in the store's actions, `DataSourceButton` (copy via `useCopyToClipboard`).
- Tests: ring buffer + redaction unit tests (no file name / TV ID / title in output), store test that actions log.
- Docs: README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Store diagnostics"), version 0.4.207 (`package.json` → the CLAUDE.md lock-file command).
