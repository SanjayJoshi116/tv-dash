## Context

`format.ts` lines 7–10 construct formatters at module load; `languageName` already uses `??=`. Outputs are pinned by `format.test.ts`.

## Decisions

- **`let x: Intl.NumberFormat | undefined; const getX = () => (x ??= new Intl.NumberFormat(…))`** per formatter; no generic memo helper (four lines).
- **Measure once** (Chrome performance panel or a micro-bench on import) and record in `Claude_History.md`; if the gain is unmeasurable, still keep (no cost).

## Risks / Trade-offs

- None beyond a first-call cost moved to first use.
