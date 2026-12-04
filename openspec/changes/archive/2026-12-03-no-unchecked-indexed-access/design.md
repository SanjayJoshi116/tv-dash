## Context

Measured 2026-12-03 (`npx tsc -p tsconfig.json --noUncheckedIndexedAccess true`): 235 errors, 97 app / 138 test. Hot spots are color math (channel arrays), fuzzy matching (DP tables), poster color (pixel buffers) and chart tables (row lookups).

## Goals / Non-Goals

**Goals:** the flag on, no `!` in app code, empty-array edge cases handled on purpose.
**Non-Goals:** rewriting algorithms; changing `Record<string, …>` static config (already read via `lookup()`).

## Decisions

- **Hot loops (`fuzzy.ts` DP rows, `posterColor.ts` pixels):** typed arrays / locals hoisted per row with a single guard, keeping the inner loop allocation-free; check with `npm run bench` that timings don't regress (> 10 % = rework).
- **Tuples where shape is fixed:** RGB / Lab triples become `readonly [number, number, number]` in `color.ts` so indexing `0..2` is safe without checks.
- **Theme palettes:** `chartColors[i % n]` → `paletteAt(colors, i)` helper in `utils/color.ts` (non-empty palette guaranteed by the theme contract test; helper falls back to `colors[0]` typed as non-empty tuple `readonly [string, ...string[]]`).
- **`!` banned in app code** by lint; tests may use it.

## Risks / Trade-offs

- [Perf in hot loops] → bench gate above.
- [Noise fixes that hide real bugs (`?? 0` everywhere)] → each fallback must be the value the empty case should show; reviewer checks against existing `'–'` / hide rules.
