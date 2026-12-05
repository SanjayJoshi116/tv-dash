## Context

The idea is P3 and explicitly conditional ("only worth it if libraries get large"). The precedent is `runtime-schema` (0.4.161): applied behind a measured gate and reverted when it failed.

## Decisions

- **Gate** (task 1): bench a generated 50k-row CSV (seeded demo generator) — time from response to first data paint, worker vs main thread, at the current version. Threshold: proceed only if > 1000 ms on the bench machine. Record numbers in CHANGELOG either way.
- **Partial publish** (if it proceeds): `parseCsvAsync` gets `onPartial(rows, done: false)` from the chunked driver every ~5000 rows; the store publishes partial rows only for the *first* load of a visit (never over data already on screen — a refresh keeps the old data until final), sets meta `partial: true`. Each partial publish is epoch-checked. Final publish clears `partial` and runs diff / guard on the full data only.
- **Warnings**: computed and published only with the final result (skips are fatal-checked over the whole file — CLAUDE.md parse rules unchanged).
- **Consumers**: `DataGate` passes data; pages that aggregate (Statistics, Dashboard totals) render their skeleton while `partial`.

## Risks / Trade-offs

- [Complexity for no user benefit at today's sizes] → the gate; rejection is an acceptable outcome.
- [Parse failure after partial paint] → error state as for a failed load (data cleared — the `refetch` contract).
