## Why

Headers must match `CSV_COLUMNS` exactly. An Excel / Sheets round-trip that pads a header (`" Name "`), changes case (`tv id`) or a hand-made file using a short name (`Actors`, `Keywords`) fails with "CSV missing required columns" or silently drops an optional column. Eighth of 16 changes for `IDEAS.md` → Utils; covers P2 "Forgiving headers".

## What Changes

- Papa `transformHeader` maps each header to its canonical `CSV_COLUMNS` header by a normalized key (trimmed, lower-case, inner whitespace collapsed); unknown headers pass through trimmed.
- `CSV_COLUMNS` rows may list `aliases` (`Actors` / `Cast` → `Actors/Actresses`, `Keywords` / `Tags` → `Keywords/Tags`, `Runtime Watched` → `Total Runtime Watched (min)`, `ID` → `TV ID`); aliases are matched with the same normalization.
- Two headers resolving to the same column → the first wins, the later one keeps its raw name (ignored) — no silent override.
- The missing-columns error still names the canonical headers.

## Capabilities

### New Capabilities
- `csv-headers`: which column headers the app accepts in a data file.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/parseSeriesCsv.ts` (+ test). Export and generator keep writing canonical headers.
- Docs: `Claude_History.md` (CSV parsing — `CSV_COLUMNS` gains `aliases`), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.111.
