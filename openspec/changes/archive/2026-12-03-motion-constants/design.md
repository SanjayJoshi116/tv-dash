## Context

`usePrefersReducedMotion()` drives every animation; each site writes its own `reducedMotion ? 'none' : '<css>'`. Recharts uses `isAnimationActive={!reducedMotion}` (unchanged). Timing constants are partly named (six `*_MS` exports) and partly literal.

## Goals / Non-Goals

**Goals:** every UI duration / delay named in one file; one helper for the reduced-motion transition.
**Non-Goals:** changing any value; making timings configurable; touching non-UI windows (`CHUNK_RELOAD_WINDOW_MS`, `REVOKE_DELAY_MS`) or `useScrollDirection`'s pixel thresholds.

## Decisions

- **Two objects:** `MOTION` holds CSS transition strings (what animates — reduced motion turns them off); `TIMING` holds ms numbers (debounces / delays — *not* animation, unaffected by reduced motion). Keeping them apart stops someone "zeroing" a save debounce for reduced motion.
- **`transition(value, reduced)`** returns `'none'` or the value. NavProgress's 150 ms delay is a `TIMING` (it hides flicker, not decoration) and stays under reduced motion, as today.
- **`motion.ts` is import-free** (plain data + one pure function), safe for any module.
- **Moved constants:** old names deleted, importers updated (compile-checked). `useScrollDirection`'s `ignoreMs = 800` default reads `TIMING.scrollAnchorGuard`.
- **Lint:** `JSXAttribute[name.name='debounce'] > JSXExpressionContainer > Literal` → "use TIMING.chartResizeDebounce".

## Risks / Trade-offs

- [Tests import the old `*_MS` names] → updated in the same change; grep before deleting.
