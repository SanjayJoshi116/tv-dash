## Why

`WORKER_MIN_CHARS` (1M chars) — the size above which a CSV is parsed in a worker — is a guess, and nothing guards parser / derive speed against regressions. Fifteenth of 16 changes for `IDEAS.md` → Utils; covers P3 "`vitest bench`".

## What Changes

- `npm run bench` (`vitest bench`) with `src/utils/parseSeriesCsv.bench.ts` and `src/utils/derive.bench.ts` on synthetic 1k / 10k / 50k-row CSVs (built with the shared `bigCsv` / `row` fixtures).
- Benchmarks: `parseSeriesCsv` per size, `summarize` + the Dashboard / Statistics derive set per size.
- Results recorded once in `Claude_History.md` (machine noted); `WORKER_MIN_CHARS` changes only if the numbers show main-thread parsing above ~50 ms well below 1M chars (or far below it at 1M).
- Not run in CI by default (timing noise); no user-visible change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `package.json` script (no new dependency — `vitest bench` is built in; still run `npx -y npm@10 install` per the lock rule if `package.json` changes); `vitest.config` bench include; two bench files; maybe `parseCsvAsync.ts` constant.
- Docs: `Claude_History.md` (Tests + numbers), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.118.
