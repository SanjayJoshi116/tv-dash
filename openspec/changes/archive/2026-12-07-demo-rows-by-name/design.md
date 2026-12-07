## Context

`demoCsv.ts` builds the header from `CSV_COLUMNS.map(c => c.header)` but each row positionally (27 values, 6 of them wrapped in `"…"` by hand). `parseSeriesCsv` skips a row whose field count differs from the header's. `DEMO_CSV` is read by the dev boot source (`?data=demo`) and by `scripts/write-demo-csv.mjs` (Vite module runner) for the public demo. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** a new optional column needs no demo edit; any column settable by name; correct quoting for any value.
**Non-Goals:** new demo rows or data (the next changes); a shared CSV writer for the app (export has `safeCell` for spreadsheet safety, a different concern: demo cells are our own constants and must stay plain CSV the parser reads back).

## Decisions

- **Row type `Partial<Record<CsvHeader, string | number>>`**, `CsvHeader = (typeof CSV_COLUMNS)[number]['header']` (the table is `as const satisfies …`), so a typo'd header fails to compile. Alternative — keys by the parser's field names (`tvId`, `posterUrl`): rejected, the CSV is what's being written and the generator's `FIELDNAMES` use headers too.
- **`toCsvRow(record)`**: `CSV_COLUMNS.map(c => quote(record[c.header] ?? ''))`. **`quote(v)`**: `String(v)`; wrap in quotes and double inner quotes when it contains `,` `"` `\r` `\n`; else as is. Plain cells stay unquoted, so the output is close to today's (byte-identical is not a goal; parsed equality is).
- **`demoRow(s: DemoShow)` stays as the friendly layer**: it computes the derived cells (Episodes Watched / Total Episodes from `episodes`, Total Runtime Watched from runtime × watched, First Air Date from the year) and the shared defaults (`'Demo Network'`, `'TV-14'`, …) into the record, then spreads `s.cells` (an optional `Partial<Record<CsvHeader, …>>` override) last. The broken record stays a raw string (it exists to have the wrong field count).
- **Equivalence check during apply**: before replacing, capture `parseSeriesCsv(DEMO_CSV)` (rows + warnings), compare after; a throwaway check, not a committed test (the next change commits `demoCsv.test.ts`).

## Risks / Trade-offs

- [Quoting differs from today's for cells that had needless quotes] → the parser reads both the same; equality is checked on parsed output.
