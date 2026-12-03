## Why

`src/constants/ui.ts` mixes layout (`SPACING`, grid columns, card style), color tables (genres, statuses, tiers), menu labels (sort / progress / mine options) and a breakpoint helper. The next Constants changes add a typography scale, gutters, genre / status metadata and motion constants — landing them in one 160-line grab-bag makes it worse. Split first so each later change has an obvious home. 1 of 13 changes for `IDEAS.md` → Constants; covers P3 "Split `ui.ts`" (done first on purpose: the other 12 then edit the new files instead of moving code twice).

## What Changes

- New `src/constants/layout.ts` (`VISUALLY_HIDDEN`, `PLAIN_LINK`, `SHOW_GRID_COLUMNS`, `STATS_BAR_COLUMNS`, `chartHeight`, `SPACING`, `SECTION_GAP`, `SECTION_STACK`, `cardShadow`, `cardStyle`).
- New `src/constants/colors.ts` (`GENRE_COLORS` + `genreTagColor`, `tier`, `ratingTierColors`, `ratingColor`, `completionColor`, `STATUSES`, `statusHex`, `statusTagColor`, `sortStatuses`).
- New `src/constants/labels.ts` (`SORT_OPTIONS`, `PROGRESS_LABELS` / `_OPTIONS`, `MINE_LABELS` / `_OPTIONS`, `GENRE_MODE_OPTIONS`, `STATS_TILE_INFO`).
- Every import migrates in this change; `ui.ts` is deleted (no long-lived re-export barrel). `ui.test.ts` → `colors.test.ts`.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/constants/*`, every importer of `constants/ui` (~35 files), `eslint.config.js` if any fence names `ui.ts`.
- `CLAUDE.md` (the "Shared helpers" heading names `src/constants/ui.ts` → the three files).
- Docs: `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P3 "Split `ui.ts`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.134 (`package.json` → `npx -y npm@10 install`)
