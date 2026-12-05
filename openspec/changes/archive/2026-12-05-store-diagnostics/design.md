## Decisions

- **`createStoreLog(capacity = 50)`**: `log({ action, outcome, ms, source, bytes? })` stamps the epoch counter (a read-only number incremented in `chooseSource` — for display only, never used for staleness, so the one-idiom rule holds) and `performance.now()`.
- **Hook points**: start / boot source outcome, openFile (opened / failed reason class / superseded), switchToSiteData, refresh (ok / unchanged / failed stage), refreshLocal results, publish (rows count, warnings count, origin), held / accepted (shrink-guard). Failure reasons logged as `TvDataError` stage, never message text.
- **Redaction** in one `formatDiagnostics()`: source → `{ kind, phase, ext }`; never names, IDs or row data; numbers only. Unit test asserts no fixture title / TV ID / file name appears.
- **`?debug=store`** read once at store creation (`URLSearchParams`); console output via `console.debug`. Not a setting (visit-only, like `?theme=`).
- **Copy**: `useCopyToClipboard` in `DataSourceButton`; text format plain lines.

## Risks / Trade-offs

- [Overhead] → fixed-size array writes; negligible.
