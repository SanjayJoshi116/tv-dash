## Context

`Theme.tiers: Record<Tier, { fill; onFill }>` per built-in theme (7). Existing contract tests: fill ≥ 3:1 on `contentBg`, `onFill` ≥ 4.5:1 on fill. Custom theme takes tiers from its base (Default Dark / Light).

## Goals / Non-Goals

**Goals:** tiers separable by lightness alone in every theme; keep green / amber / red meaning.
**Non-Goals:** a blue / amber / vermillion re-hue; shape glyphs (▲ ● ▼); a colorblind theme or setting.

## Decisions

- **Lightness separation, not re-hue.** Options: (a) blue / amber / vermillion, (b) shape glyphs on badges, (c) keep hues, force lightness steps. (b) adds clutter to tiny badges that already show the number; (a) breaks the near-universal good=green reading and every theme's character. (c) chosen: fixes grayscale and every CVD type at once, and the number is always present as a second channel.
- **Metric:** pairwise `contrastRatio(fillA, fillB) >= 1.4` (WCAG luminance ratio, already in `utils/color.ts`). 1.4 is large enough to read as different grays at badge size, small enough to coexist with the 3:1-on-background floor in light themes (fills must stay dark there: luminance ≤ ~0.30 on white, so e.g. ≈ 0.30 / 0.19 / 0.11).
- **Ordering:** dark themes — warning lightest, success middle, danger darkest; light themes — warning darkest is impossible with amber's nature, so success lightest-feasible / warning middle / danger darkest, whatever passes. Order is not specified; only separation is.
- **Retune procedure:** adjust lightness (HSL L) of the failing fill in its hue, re-pick `onFill` with `readableTextOn`, re-run the contract tests. `star` and status colors untouched.

## Risks / Trade-offs

- [Dark-theme danger gets darker → closer to 3:1 floor] → test enforces both floors at once.
- [Visible shift in familiar colors] → hue kept; CHANGELOG note.
