## Why

When two columns resolve to one field the first wins, so a `Cast` column placed before `Actors/Actresses` takes over the actors. The exact canonical header should always beat an alias. Sixth of 12 changes for `IDEAS.md` → Utils; covers P3 "Exact header beats an alias".

## What Changes

- Pre-scan the header row (Papa `beforeFirstChunk`, works for text and `File` input, main thread and worker): when a field has both its canonical header and an alias, the alias column is renamed so it's ignored; between two aliases (or two exact headers) the first still wins.
- `headerKey` / `CANONICAL_HEADER` become private; their test goes through `parseSeriesCsv` outcomes instead of re-deriving the production map.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-headers`: the standard header wins over an alternative name regardless of column order.

## Impact

- `src/utils/parseSeriesCsv.ts` (+ tests; property test unaffected); worker uses the same parser.
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Exact header beats an alias"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.125 (`package.json` → `npx -y npm@10 install`)
