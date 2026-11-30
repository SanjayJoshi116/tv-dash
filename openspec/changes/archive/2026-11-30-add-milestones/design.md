## Context

Totals already exist in `derive.ts` (`totalHoursWatched`, `totalEpisodesWatched`); `progressOf` classifies completion. Dashboard sections live in `src/pages/dashboard/`, take `theme` as props; `StatCard` is the stat tile; colors must come from `Theme`.

## Goals / Non-Goals

**Goals:** data-driven track table; one pure function → view model; compact row that wraps on mobile.

**Non-Goals:** dated achievements ("this month"), notifications / confetti, persistence.

## Decisions

- **`MILESTONE_TRACKS`**: `{ id, label, unit, thresholds: readonly number[], value: (data) => number, icon }[]` in `utils/milestones.ts` (icon keys, not components — `utils` stays React-free; the section maps keys to antd icons). `milestoneProgress(data)` → per track `{ earned: number | null, next: number | null, value }`.
- **Hours:** `Math.floor(totalMinutes / 60)` (don't round up into a badge).
- **Explored genres:** genres with ≥ 5 shows where every show's `progressOf` is `completed`; counted via `Object.create(null)` count maps (CSV-key rule).
- **UI:** `Card size="small" title="Milestones"` with a wrapping flex row of up to 5 tiles; each tile: earned badge (`TrophyOutlined` etc. in `theme.star`, label "1,000 hours") + next ("742 / 1,000" + antd `Progress` `strokeColor={theme.token.colorPrimary}`, `aria-label`). Numbers via `toLocaleString()`. Placed below the stat cards row.

## Risks / Trade-offs

- [Thresholds feel arbitrary for big / small libraries] → tables chosen to cover 10 → 500 shows; easy to extend (one array).
- [Visual noise on the Dashboard] → becomes hideable with `add-customizable-dashboard`.
