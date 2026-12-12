## Why

A data file whose leading empty line ends in CRLF while its rows end in LF fails to load with "missing required columns". The CSV parser guesses the line ending from the first line break it sees, takes CRLF, and reads the whole file as one header line. Empty lines before the header are already meant to be ignored (0.4.125); this one combination of line endings still breaks it. Confirmed 2026-12-12: `"\r\nA,B\n1,2\n3,4\n"` → fields `["A","B\n1","2\n3","4\n"]`, 0 rows.

## What Changes

- Empty lines before the header row are removed before parsing, whatever their line endings, so the parser guesses the line ending from the header and rows.
- No change for files without leading empty lines, or whose leading empty lines match the rows.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `csv-headers`: "Headers match loosely" states that empty lines before the header are ignored whatever their line endings, with a mixed-endings scenario.

## Impact

- Code: `src/utils/parseSeriesCsv.ts` only (the one parse driver; the worker and the Blob path call it with the text).
- Warnings keep saying `record N` (not line numbers), so dropping leading lines changes no warning.
- Tests: `parseSeriesCsv.test.ts`, and the worker test if it covers text equivalence.
