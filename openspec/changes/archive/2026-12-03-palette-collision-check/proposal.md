## Why

Semantic palettes are defined apart and can silently coincide on one screen: Returning Series green (`#52c41a`) equals Default Dark's "good" tier fill, Comedy gold matches Default Dark's star, and genre / status presets overlap for rare values. On Show Detail a status tag, genre tags, a rating badge and a completion color sit side by side. 9 of 13 changes for `IDEAS.md` → Constants; covers P2 "Collision check between palettes".

## What Changes

- A test (`colors.test.ts`) encoding which palettes share a screen and must stay apart:
  - frequent status tag presets (Returning Series, Ended, Canceled) vs common-genre presets (Show Detail, cards): disjoint (rare statuses may share — 9 common genres can't fit in the 7 presets free of all six status colors);
  - status hexes vs each theme's tier fills and `star`: ΔE (CIE76) ≥ 15;
  - common-genre preset -6 shades vs each theme's tier fills and `star`: ΔE ≥ 15.
- Fix whatever fails, preferring theme-side tweaks (tiers were retuned by `colorblind-safe-tiers`) over status hexes (which must equal their tag preset).
- `utils/color.ts` gains `deltaE(a, b)` (sRGB → Lab, CIE76) — color math lives only there.
- A table of the rules in `Claude_History.md`.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `semantic-colors`: adds "Different meanings never share a color on one screen".

## Impact

- `src/utils/color.ts` (+ test), `src/constants/colors.test.ts`, possibly `src/themes.ts` values or a genre preset.
- Docs: `Claude_History.md` (§ Theme System: collision table), `IDEAS.md` (remove Constants P2 "Collision check between palettes"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.142 (`package.json` → `npx -y npm@10 install`)
