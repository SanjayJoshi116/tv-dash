## Context

`STATUSES` (`constants/colors.ts`) holds per status a fixed `hex`, `onHex`, antd `tag` preset, labels and `unaired`; `statusHex(status, fallback)` is the own-key lookup for CSV strings. Theme surfaces: the page (`theme.contentBg`) and cards / tables (antd's rendered `colorBgContainer`, derived from the theme token — `antdTheme.ts` already computes both as `bgs` to shift `colorLink`, cached per theme). `withContrast(color, backgrounds, min)` (`utils/color.ts`) shifts lightness (hue and saturation kept) until every background passes, lightening on dark backgrounds and darkening on light ones. Contract tests in `colors.test.ts` check `onHex` vs `hex` and ΔE ≥ 15 between status / genre colors and tier fills / star, per theme but with the fixed status hexes.

## Goals / Non-Goals

**Goals:** status colors that pass on every theme with the smallest change; one helper; the existing ΔE guarantees re-checked against what's drawn.

**Non-Goals:** antd status `Tag`s (preset colors with their own text; unchanged); the poster-card badge (on the image); per-theme status tables in `THEME_DEFS`.

## Decisions

- **Pure `statusColor(status, surfaces, floor, fallback)` in `constants/colors.ts`** = `withContrast(statusHex(status, fallback), surfaces, floor)`, plus `statusOnColor(color) = readableTextOn(color)` (asserted ≥ 4.5 by test) and `statusFloor(theme)` (4.5 for High Contrast, following its chart-color contract in `builtin-themes`; 3 otherwise). The surfaces are an argument because `constants/colors.ts` is imported by utils and must not pull in antd's token derivation.
- **`surfaceBackgrounds(theme)` exported from `antdTheme.ts`** (the existing `[contentBg, rendered.colorBgContainer]`, same per-theme cache) rather than re-deriving: one definition of "the surfaces". A small hook `useStatusColor()` (in `src/hooks/`, reads `useTheme()`) returns `(status, fallback) => statusColor(status, surfaceBackgrounds(theme), statusFloor(theme), fallback)` for the components.
- **Fallback colors** (unknown statuses take a palette color) are chart colors already contract-tested ≥ 3:1; passing them through `withContrast` is a no-op and keeps one code path.
- **Callers:** `ChartsSection` (status chart fills + legend), `SidebarTabs` (Watch Status bars), `NotStartedList` (empty-state icon) switch to `useStatusColor()`. `ShowCard`'s corner badge keeps `STATUSES[...].hex` / `onHex`.
- **Tests:** for every built-in theme and both Custom bases: each known status ≥ floor on both surfaces; unchanged where the fixed hex passes; hue within a few degrees of the original; ΔE ≥ 15 between shifted statuses and tier fills / star (existing check, now per theme with shifted colors); ΔE between the shifted frequent statuses (Returning / Ended / Canceled) ≥ the existing genre-distinctness floor. If a shift breaks recognizability or a ΔE floor, add a per-status override in `STATUSES` for that background family (decided during apply, noted in design history) rather than weakening a floor.

## Risks / Trade-offs

- [A darkened green on light themes reads olive] → the hue-kept shift is the minimum needed; reviewed by eye on Default Light / Solarized Light in apply.
- [A chart and its legend could disagree if one caller is missed] → both read the same helper; the e2e check reads one rendered fill.
