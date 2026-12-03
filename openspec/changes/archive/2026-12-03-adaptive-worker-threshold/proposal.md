## Why

`WORKER_MIN_CHARS` (500k since v0.4.118, from one laptop's bench) compares characters for a string and bytes for a `File`; UTF-8 bytes overstate non-Latin text, and slower phones cross 50 ms of main-thread parsing much earlier. Eleventh of 12 changes for `IDEAS.md` → Utils; covers P3 "Worker threshold per input".

## What Changes

- `workerThreshold(env)` (pure, in `parseCsvAsync.ts`): `WORKER_MIN_CHARS` by default, a quarter of it on low-end devices (`navigator.hardwareConcurrency <= 4` or `navigator.deviceMemory <= 4`, where present).
- Blob sizes are compared in bytes against the same threshold (UTF-8 overstating characters only moves non-Latin files to the worker earlier — the safe side); documented, not converted.
- Rejected for now: a time-based switch (parse a first chunk, then move) — the step parser can't hand its state to a worker; noted in design.
- No behavior change visible to users (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/parseCsvAsync.ts` (+ tests).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Worker threshold per input"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.130 (`package.json` → `npx -y npm@10 install`)
