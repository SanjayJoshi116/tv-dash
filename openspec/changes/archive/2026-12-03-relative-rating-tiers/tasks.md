## 1. Scale

- [x] 1.1 `constants/colors.ts`: `RatingScale`, `FIXED_RATING_SCALE`; `ratingTierColors` / `ratingColor` take `scale` (default fixed); tests
- [x] 1.2 `utils/derive.ts`: `relativeRatingScale(data)` (nearest-rank p75 / p10, ≥ 20 rated else fixed, WeakMap cache); tests incl. nulls ignored, < 20 → fixed, same array → same object

## 2. Setting + hook

- [x] 2.1 `settingsSchema.ts`: `ratingTiers` row + parser (default `'fixed'`); settings tests (invalid → default, reset clears)
- [x] 2.2 `hooks/useRatingScale.ts`: setting (live via `subscribeSetting`) + data → `RatingScale`; jsdom test incl. cross-tab update

## 3. UI

- [x] 3.1 Pass `scale` from pages to every rating-colored component (`RatingBadge` users, StatsBar, DashboardPage tile, Highlights, rating charts); `grep -rn "ratingColor\|ratingTierColors\|RatingBadge" src` finds none left on the default
- [x] 3.2 `ThemeToggle.tsx`: customize popover for every theme; "Rating colors" `Segmented` (id + name) with cutoff help line; custom controls only for Custom
- [x] 3.3 e2e: switch to relative → a known `TEST_CSV` show's badge changes tier; add rows to `TEST_CSV` if needed to reach 20 rated shows

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, targeted e2e
- [x] 4.2 `Claude_History.md` (§ Theme System: relative scale; § localStorage: `ratingTiers`), README (setting), `IDEAS.md` (remove Constants P3 "Data-driven rating tiers"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.145 (`package.json` → `npx -y npm@10 install`)
