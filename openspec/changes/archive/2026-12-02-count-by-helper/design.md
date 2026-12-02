## Context

`rankedValues` already counts with a `Map` and ties by name (`uniqueNetworks`); the distributions use `Object.create(null)` records without a tie-break.

## Decisions

- **`Map` inside `countBy`** — no prototype keys by construction (`constructor` as a genre is safe); `rankedValues` becomes `countBy(...).map(r => r.name)`.
- **Dedupe per show** with a `Set` for list keys (lists are already deduped by the parser; this makes `countBy` safe for any picker).
- **`null` key = skipped** (status `''` → callers pass `s.status || null`; language / age rating are already `null`).
- **Tie-break `a.name.localeCompare(b.name)`** — deterministic and the same rule as `rankedValues`; `localeCompare` without locale args matches existing code.
- **Not converted:** `showsByYear`, `watchTimeByDecade`, `watchTimeByYear`, `topGenreByWatchTime`, `completionByGenre` — numeric keys or sums, not counts (only the convention fixes apply).

## Risks / Trade-offs

- [Tests pinning tie order by CSV order] → update them; that order was accidental.
