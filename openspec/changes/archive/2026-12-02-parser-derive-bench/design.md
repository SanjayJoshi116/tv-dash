## Context

`bigCsv(minChars)` (`parseWorker.fixture.ts`) builds a CSV at least `minChars` long from fixture rows. Unit tests run with `vitest run` (node env); bench files must not be picked up by `npm test`.

## Decisions

- **`*.bench.ts`** under `src/utils/`, included only by `vitest bench` (its default `benchmark.include`); test-only fixture imports are allowed there (lint fence exempts `*.bench.*` — add to the exemption globs).
- **Sizes by rows** (1k / 10k / 50k) via a small `rowsCsv(n)` helper in the bench file built on `row()` with varied names / IDs (unique IDs required).
- **Threshold rule:** pick the size where main-thread parse ≈ 50 ms on the dev machine (a long task) and convert to chars; change `WORKER_MIN_CHARS` only if it differs from 1M by more than 2×. Either way, record the numbers and the decision.
- **No CI step**; `npm run bench` documented under Commands.

## Risks / Trade-offs

- [Numbers vary by machine] → recorded with CPU / Node version; the decision rule tolerates 2×.
