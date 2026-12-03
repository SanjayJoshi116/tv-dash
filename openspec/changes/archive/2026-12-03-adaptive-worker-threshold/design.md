## Context

`parseCsvAsync(input, { createWorker?, onStrategy?, onProgress? })`: `csvSize(input) < WORKER_MIN_CHARS || no Worker` → main thread. Bench: ~110 ms per 1M chars on a Ryzen 5 3550H; 50 ms ≈ 0.45M. A mid phone is ~3–4× slower.

## Decisions

- **Pure `workerThreshold({ cores?, memoryGb? })`**, read from `navigator` once per call; tests pass values directly (no `navigator` stubbing).
- **Low-end factor ¼ (125k)** ≈ 50 ms at 4× slower; a single rule, no device table.
- **No time-based switch**: Papa's step parse state can't move to the worker; restarting in the worker would waste the first chunk's work and complicate progress. Revisit only with field data.
- **`onStrategy` reports the threshold used** (dev-only log already prints strategy).

## Risks / Trade-offs

- [`deviceMemory` absent (Firefox / Safari)] → only `hardwareConcurrency` counts; absent both → default.
- [More worker parses on low-end] → a worker start is ~10–30 ms; still below the main-thread cost at that size.
