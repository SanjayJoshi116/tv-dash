## Why

`parseSeriesCsv.property.test.ts` checks parsing only; the export's promise — re-importing an exported file gives back the same library — is covered by a few hand-picked cases in `exportData.test.ts`. Ninth of 12 changes for `IDEAS.md` → Utils; covers P3 "Export round-trip property".

## What Changes

- `exportData.property.test.ts`: for generated `TvSeries` arrays (formula-leading text, quotes, commas, newlines, unicode, unknown `null`s, lists, seasons-watched), `parseSeriesCsv(toSeriesCsv(rows))` returns the same rows (modulo documented normalizations: a text starting with `'=` loses its apostrophe; lists deduped / trimmed) and no warnings.
- Hand-picked round-trip cases in `exportData.test.ts` that the property covers are removed; format-pinning cases (BOM, CRLF, header order, `safeCell`) stay.
- Tests only (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `src/utils/exportData.property.test.ts`; `exportData.test.ts` trimmed; shared arbitraries in a fixture.
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Export round-trip property"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.128 (`package.json` → `npx -y npm@10 install`)
