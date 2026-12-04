## Context

`tsc -b` builds the root project (src) and `tsconfig.node.json` (boot-script modules + `vite.config.ts`). E2E specs import `@playwright/test` and Node APIs.

## Goals / Non-Goals

**Goals:** e2e code fails CI on type / lint errors without running a browser.
**Non-Goals:** changing what the specs test.

## Decisions

- **A referenced project, not `include` in the app tsconfig:** different `types` (`node` vs DOM-only app) and no app path aliases leaking into tests; `composite` + `outDir` under `node_modules/.tmp` like `tsconfig.node.json` (no emit allowed on a referenced project).
- **Same strictness as the app** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`); `!` is allowed in e2e as in unit tests.
- **ESLint:** one config block for `e2e/**` + `playwright*.config.ts` with Node globals; React rules off there.

## Risks / Trade-offs

- [Many existing errors under strict flags] → measure first; fix in this change (they are test code), no blanket disables.
