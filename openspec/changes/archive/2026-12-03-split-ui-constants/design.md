## Context

`ui.ts` (159 lines) is imported by ~35 files, including the skeletons in the main bundle. It already imports `types/*`, `utils/lookup`, `utils/responsiveColumns` (type only) and `themes` (type only).

## Goals / Non-Goals

**Goals:** three cohesive files; every importer migrated in one go; no runtime change.
**Non-Goals:** renaming any export; changing values; a `constants/index.ts` barrel.

## Decisions

- **Three files, by reason-to-change:** `layout.ts` (sizes, spacing, card look — changes with visual layout), `colors.ts` (semantic color tables + tier math — changes with palettes), `labels.ts` (user-facing option text — changes with copy). `STATS_TILE_INFO` is copy → `labels.ts`. `chartHeight` is a size → `layout.ts`. The idea named `sort.ts`; `labels.ts` fits better since it also holds progress / mine / genre-mode options.
- **No transitional re-export.** One commit migrates every import (mechanical, typechecked). A lingering `ui.ts` barrel would invite new imports from it. Alternative (keep `ui.ts` re-exporting) rejected: nothing outside the repo imports it.
- **Imports stay type-only where they were** (`Theme`, `Tier`, `Screens`) so `layout.ts` / `labels.ts` pull in no runtime code beyond `types/*`.
- `ui.test.ts` becomes `colors.test.ts` (all its cases are color tests); no new tests needed — `tsc` + the existing suite prove the move.

## Risks / Trade-offs

- [Merge churn in many files] → do it first, before the other 12 Constants changes, in one commit.
- [Chunking shift] → the skeletons now import only `layout.ts`; check `npm run build` chunk list for an unexpected new shared chunk.
