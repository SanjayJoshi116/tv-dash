## Why

The parser suite is example-based. Its invariants — no crash on any cell text, unknown → `null` (never `0` / `NaN`), `seasonsWatched` unique positive integers, lists trimmed and deduped, any quoted text round-trips through `Papa.unparse` — hold for the examples we thought of. Property tests check them for generated input. Twelfth of 16 changes for `IDEAS.md` → Utils; covers P2 "Property-based parser tests". Runs after the parser changes (soft warnings, headers, poster allow-list) so it covers the final rules.

## What Changes

- Dev dependency `fast-check`.
- `src/utils/parseSeriesCsv.property.test.ts`: arbitraries for each column kind (valid, blank, `N/A`, junk, unicode, quotes, commas, newlines, formula prefixes) and properties over `parseSeriesCsv(csv(rows))`.
- Fixed seed in CI (`fc.configureGlobal({ seed, numRuns: 200 })`), overridable by env for local exploration.
- No production change (`skip_specs`); any bug found becomes its own fix with a regression example.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `package.json` + `package-lock.json` (`npx -y npm@10 install`; check `grep vitest/node_modules/esbuild package-lock.json`).
- New test file only; uses `csv` / `row` from `parseSeriesCsv.fixture.ts` (never re-declared).
- Docs: `Claude_History.md` (Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.115.
