## Context

`fast-check` is a dev dependency (v0.4.115), seeded globally (`seed: 20261202`, `numRuns: 200`, `FC_SEED` / `FC_RUNS`). `toSeriesCsv(rows, personal?)`: BOM, `Papa.unparse` CRLF, `null` → `''`, lists `', '`, text through `safeCell`. The parser normalizes unknowns (`posNum`, `optStr`), dedupes lists, `unguardCell`s.

## Decisions

- **Generate valid post-parse rows** (`arbTvSeries` in a new `exportData.fixture.ts` or the existing property fixture): only values the parser can produce (positive / null optional numbers, integer seasons ≤ 1000, deduped trimmed non-blank list items without `,` — the list separator — and allowed poster URLs or `''`). Then the property is exact equality, no normalization oracle.
- **Separate guarded-text example tests** for the documented lossy case (`'=x` → `=x`), so the property never needs exceptions.
- **Personal columns**: one extra property — with `personal`, re-import still yields the same rows (extra columns ignored).

## Risks / Trade-offs

- [A counterexample in a real bug] → fix in the export / parser, add an example test beside it (the project's rule for property failures).
