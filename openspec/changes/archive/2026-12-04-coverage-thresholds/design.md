## Context

Vitest 4 with the default node env; `App.test.tsx` is slow. CI runs `npm test` once.

## Goals / Non-Goals

**Goals:** a floor that fails CI when `utils` / `hooks` coverage drops.
**Non-Goals:** a project-wide percentage target; component coverage gates.

## Decisions

- **v8 provider** (no instrumentation build step, matches Vitest's default).
- **Floors = measured baseline − 2 points**, rounded down, per glob (`src/utils/**`, `src/hooks/**`); fixtures and `*.test.*` excluded.
- **One CI test run:** coverage replaces the plain run (no double execution); local `npm test` stays fast.

## Risks / Trade-offs

- [Coverage run slower in CI] → measure; acceptable up to +30 % of the test step.
