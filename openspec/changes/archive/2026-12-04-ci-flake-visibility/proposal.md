## Why

A full `npm run e2e` usually has 1–3 one-off failures that pass alone; some tests sit close to their limits (`personal.spec` "Statistics compares with TMDB" ~20 s alone, times out at 30 s with parallel workers; Show Detail's lazy chunk vs `cross-navigation`'s 15 s heading wait). CI already retries once, but flaky passes aren't surfaced. 5 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- Known long tests get `test.slow()` (3× timeout) instead of racing the default limit.
- CI publishes the Playwright report on every run (not only on failure) and adds a job summary line listing tests that passed only on retry (`flaky`).
- Local runs keep `retries: 0`; CI keeps `retries: 1`.
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `playwright.config.ts` (reporters), `.github/workflows/ci.yml` (report upload, flaky summary step), `e2e/personal.spec.ts`, `e2e/cross-navigation.spec.ts` and other specs measured as slow; `Claude_History.md` (E2E), `BUG_BACKLOG.md`.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Flake visibility"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.168 (`package.json` → the CLAUDE.md lock-file command)
