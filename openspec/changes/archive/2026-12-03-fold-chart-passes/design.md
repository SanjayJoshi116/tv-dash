## Context

`summary.ts` walks rows once per array (`WeakMap` cache) and `summary.test.ts` proves equivalence against reference implementations kept in the test. Year-keyed outputs need gap-free ordered years and the existing `yearBounds` rules.

## Decisions

- **Accumulate raw, shape late**: the loop fills `Map<number, …>` / small arrays; each derive function does its own (cheap, O(keys)) shaping — gap filling, sorting, percentages — so outputs stay byte-identical.
- **Decades from years**: `watchTimeByDecade` sums `yearMinutes` by `Math.floor(y / 10) * 10` — no second row pass.
- **Rating buckets**: the bucket function's boundaries move to a shared const used by both the loop and the label code.
- **Equivalence**: every folded function vs its pre-change implementation (copied into the test) on the fixture + generated 2k rows, as `single-pass-summary` did.
- **Keep or drop decision by numbers**: if `chartRows` at 50k doesn't drop by ≥ 30 %, revert the fold and record the numbers instead (the IDEAS note says it's only worth it at tens of thousands of rows).

## Risks / Trade-offs

- [Summary grows for pages that don't need charts] → a handful of small maps; Dashboard already computes most of them.
