## Context

Palettes: `STATUSES` (fixed hex = antd preset -6, tag preset), genre table (antd presets, from `tv-genre-colors`), per-theme `tiers` + `star` (`themes.ts`). antd preset -6 hexes are available from `@ant-design/colors` (`presetPrimaryColors`) — already a transitive dependency of antd.

## Goals / Non-Goals

**Goals:** a test that fails when two meanings collide on a shared screen; fix today's collisions.
**Non-Goals:** checking chart series colors (`chartColors`) against each other; checking unrelated screens.

## Decisions

- **Metric: CIE76 ΔE ≥ 15.** Simple (Lab distance), adequate for "visibly different" at tag size; ΔE2000 is more exact but needless complexity here. `deltaE` + `hexToLab` in `utils/color.ts` with unit tests (known pairs).
- **Disjoint presets: frequent statuses only** (decided during apply). The nine common genres need nine presets; only seven antd presets are free of all six status colors, so Drama / Animation / Action & Adventure keep sharing blue / purple / orange with In Production / Planned / Pilot (0 shows in the real CSV; the tag text disambiguates). Custom genre hexes were rejected (they'd break the preset-only genre table).
- **Which genre colors count:** the nine common genres (`tv-genre-colors` list). Rare genres may share — they rarely appear and text disambiguates.
- **Genre side compared as its preset -6 hex** (`presetPrimaryColors[name]`), the closest single hex to the tag's visible border / text. Import `@ant-design/colors` in the test only (no new runtime dependency; add as devDependency only if it isn't resolvable directly).
- **Fix order:** (1) theme tier / star values (keep colorblind separation + contrast tests green), (2) genre preset choice, (3) never status hexes (bound to their tag preset).
- **Rules table** in `Claude_History.md`: pair, screens where they meet, threshold — so a new palette knows where to add a row.

## Risks / Trade-offs

- [Fix cascades through three contract tests] → iterate locally; each tweak is a single hex.
