## Context

Vitest 4 ships `expectTypeOf`; its assertions are type-only (no-ops at runtime). `tsc -b` type-checks everything under `src`, tests included, in `npm run build` (CI).

## Goals / Non-Goals

**Goals:** a failing type guarantee fails CI.
**Non-Goals:** Vitest's `--typecheck` mode / `*.test-d.ts` (a second checker run and config for what `tsc -b` already does).

## Decisions

- **`@ts-expect-error` for negatives:** if the line starts compiling, `tsc` reports an unused directive — that's the failure signal. Each one carries a short comment naming the guarantee.
- **One file** in `src/types/` (guarantees span modules but are about types); grouped with `describe` blocks per guarantee for readability.
- **Exhaustiveness** via `expectTypeOf<keyof typeof SORT_LABELS>().toEqualTypeOf<SortKey>()` style, not runtime key comparisons.
- **CLAUDE.md:** one line under Tests — "type guarantees go in `src/types/types.test.ts`".

## Risks / Trade-offs

- [Assertions tied to exact type spelling break on harmless refactors] → assert behavior (assignable / not assignable, key sets), not printed type text.
