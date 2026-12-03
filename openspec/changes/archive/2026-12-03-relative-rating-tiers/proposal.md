## Why

Rating tiers are fixed at 8 / 6, so in a library of mostly well-rated shows 88 of 159 ratings are amber and green means "TMDB likes it", not "one of the best things *you* watched". An opt-in relative scale (top 25% of your rated shows green, bottom 10% red) makes the color mean "good for you". 12 of 13 changes for `IDEAS.md` → Constants; covers P3 "Data-driven rating tiers".

## What Changes

- New setting `ratingTiers: 'fixed' | 'relative'` (`SETTINGS_SCHEMA` row, default `'fixed'`; reset with the other settings; live across tabs via `subscribeSetting`).
- `RatingScale = { high: number; mid: number }`; `FIXED_RATING_SCALE = { high: 8, mid: 6 }`; `relativeRatingScale(data)` = 75th / 10th percentile of known ratings in the whole library, cached per data array (WeakMap); fewer than 20 rated shows → fixed.
- `ratingTierColors` / `ratingColor` take a `scale` argument (default fixed). Pages get it from `useRatingScale()` (setting + `useTvData`) and pass it down by props.
- A "Rating colors" `Segmented` (Fixed / Relative to my library) in the theme customize popover, which becomes available for every theme; its help line shows the current cutoffs.
- Completion tiers unchanged.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `semantic-colors`: "Tier colors come from the active theme" — rating thresholds depend on the chosen scale; adds "Relative rating colors".

## Impact

- `src/constants/colors.ts`, `src/utils/derive.ts` (percentile scale), `src/utils/settingsSchema.ts` (+ parser), new `src/hooks/useRatingScale.ts`, `ThemeToggle.tsx`, rating color callers (`RatingBadge` + its users, `StatsBar`, `DashboardPage`, `Highlights`, rating charts).
- Docs: `Claude_History.md` (§ Theme System, § localStorage), `IDEAS.md` (remove Constants P3 "Data-driven rating tiers"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", README (user-facing setting), version 0.4.145 (`package.json` → `npx -y npm@10 install`)
