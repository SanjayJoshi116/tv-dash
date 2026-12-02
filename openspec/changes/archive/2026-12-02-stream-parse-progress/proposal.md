## Why

Big CSVs already parse in a worker (v0.4.70), but in one go: opening a multi-megabyte local file shows only a spinning button until the whole parse finishes, with no sign of how far along it is or whether it's stuck. Last of nine sequential changes from `IDEAS.md` → Hooks; covers P3 "Streaming parse with progress".

## What Changes

- Files parsed in the background report **progress**: while a local file of 1 MB or more is opened, the Data panel's Open button and the drop overlay's confirmation show "Reading <name>… 42%", updated a few times per second, ending when the data appears or the open fails.
- The background parse walks the file row by row and reports how much of the text it has consumed; the result — rows, warnings and their order, errors — is **identical** to today's parse (warnings are listed, copied and hashed for the dismissed-warnings memory, so their order must not change).
- Small files and the main-thread fallback (no `Worker`) parse as today, without progress.
- The site's CSV load keeps its page skeleton (no percentage there).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`: "Big files don't freeze the page" — the loading indication shows how much of a large file has been read.

## Impact

- `src/utils/parseSeriesCsv.ts` (a row-by-row entry sharing the row / warning logic with the one-shot parse), `src/workers/parseCsv.worker.ts` (progress messages, throttled), `src/utils/parseCsvAsync.ts` (`onProgress`), `src/hooks/useTvDataSource.ts` (or the data store after `add-tv-data-store`: `openProgress` in meta), `src/components/DataSourceButton.tsx`, `src/components/FileDropOverlay.tsx`.
- Tests: parity test — one-shot vs row-by-row over every fixture + generated CSVs (quoted newlines, BOM, field-count / invalid / duplicate rows, broken quote fatal, all rows skipped) deep-equal incl. warning order; `parseCsvAsync.test.ts` (fake worker progress → `onProgress`, monotonic, ends at 1); meta progress reset on success / failure / supersede; e2e `data-source.spec.ts` (a generated ~5 MB file → a percentage appears, then the data).
- Docs: `CLAUDE.md`, `IDEAS.md` (remove the idea; the Hooks section is then empty of shipped items), `CHANGELOG.md`, `features.txt`, version 0.4.87.
