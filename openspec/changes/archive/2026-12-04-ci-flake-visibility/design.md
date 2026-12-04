## Context

`playwright.config.ts` already has `retries: process.env.CI ? 1 : 0`; the report is uploaded only on failure, so a retried-then-passed test is invisible.

## Goals / Non-Goals

**Goals:** flaky tests visible in every CI run; long tests no longer time out under load.
**Non-Goals:** raising the global timeout; quarantining tests.

## Decisions

- **`json` reporter in CI** next to `html`; a small Node script (`scripts/flaky-summary.mjs`) reads it and appends `outcome: flaky` tests to `$GITHUB_STEP_SUMMARY`.
- **`test.slow()` by measurement:** tests whose solo duration is > 50 % of their limit (from one `--reporter=json` run) get it, with a comment naming the measured time.

## Risks / Trade-offs

- [Slow marks hide real regressions] → the measured time is in the comment; re-measure when a slow test grows.
