## Context

`ratingTierColors(v, theme)` (`constants/colors.ts`) uses `tier(v, 8, 6)`. Callers: `RatingBadge` (ShowCard, Show Detail, lists), `StatsBar` / `DashboardPage` avg-rating tile, `Highlights`, rating charts. Settings: typed `SETTINGS_SCHEMA` rows, live via `subscribeSetting`. Components receive data via props; pages read contexts.

## Goals / Non-Goals

**Goals:** opt-in library-relative rating cutoffs; same color for a show everywhere; live setting.
**Non-Goals:** relative completion tiers; per-filter / per-scope cutoffs; user-entered cutoffs.

## Decisions

- **Percentiles: high = p75, mid = p10** of non-null `voteAverage` over the full data array (nearest-rank on the sorted values, so cutoffs are real ratings). Whole library, never the filtered list — a show's color must not change as filters change. Minimum 20 rated shows, else `FIXED_RATING_SCALE` (percentiles of a handful are noise).
- **`relativeRatingScale(data)` in `utils/derive.ts`, cached in a WeakMap per data array** (like `getTvIndex`); recomputed only when data changes.
- **Plumbing by argument, not context.** `ratingTierColors(v, theme, scale = FIXED_RATING_SCALE)`; `useRatingScale()` (hook: `readSetting` + `subscribeSetting('ratingTiers')` + `useTvData()` data) is called by pages, and the scale is passed as a prop like `theme` already is. Rejected: folding the scale into `ThemeContext` (couples theme to data) or a new context (CLAUDE.md: no second published copy of store state). `RatingBadge` gains a `scale` prop.
- **Setting:** `ratingTiers` row, parser accepts `'fixed' | 'relative'`, default `'fixed'`; part of `SETTINGS_KEY`, so `resetSettings()` already clears it. No migration (new key).
- **UI:** the theme customize popover button is shown for every theme; inside, a "Rating colors" `Segmented` (`id="rating-tiers"`, `name`) + help text "Good ≥ 8.3 · poor < 6.9" (computed, `formatRating`) or "Using fixed cutoffs (fewer than 20 rated shows)". Custom accent / base controls render only for the Custom theme.
- **Avg-rating tile** uses the same scale (under relative it will usually be medium — correct: average is middling for you).

## Risks / Trade-offs

- [Prop threading through many callers] → compile-checked; default arg keeps untouched callers on fixed until migrated — tasks require migrating all rating-colored callers.
- [Popover discoverability] → acceptable for an opt-in; README mention.
