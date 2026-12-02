## Why

Since 0.4.78 an `openFile` overtaken by another source or a newer open resolves `{ ok: false, reason: 'another data source was chosen meanwhile' }`, and `announceOpen` shows it as an error toast — "Couldn't use mine.csv: another data source was chosen meanwhile" — even when the overtaken open was a background `refreshLocal` on tab return the user never asked for, or when the user themselves just picked the newer file. Nothing failed; the user got what they chose. Separately, the 0.4.78 test for "Use the site's data right after opening a file" passes even without the `queueLocal` fix (fake-indexeddb finishes the put before the delete), so the fix has no regression guard. Third of nine sequential changes from `IDEAS.md` → Hooks; covers P2 "Quiet superseded file opens" and "Deterministic remembered-file write-order test".

## What Changes

- An open overtaken by a newer choice resolves a distinct **superseded** result; the Data panel, the drop overlay and the tab-return follow show **no toast** for it. Real failures (too big, not a CSV, unreadable, broken) keep their error toast.
- The remembered-file write-order test holds the IndexedDB write until after "Use the site's data" has queued its delete, so it fails without the write queue.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`: new requirement — an open overtaken by a newer choice says nothing.

## Impact

- `src/context/useTvDataContext.ts` (`OpenFileResult` gains `{ ok: false; superseded: true; name }`), `src/hooks/useTvDataSource.ts` (`openFile` returns it in both superseded spots; "the dashboard is closed" also counts), `src/utils/dataSourceEvents.ts` (`announceOpen` ignores it), `src/components/DataSourceButton.tsx` (`announceRefresh` path).
- Tests: `useTvDataSource.test.ts` (superseded result in the two existing overtaken-open tests; write-order test with a held `writeLocalSource` via `vi.mock` of `../utils/csvCache` partial), `dataSourceEvents` test for `announceOpen` (no toast for superseded), `DataSourceButton` behavior via the existing e2e unchanged.
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.81.
