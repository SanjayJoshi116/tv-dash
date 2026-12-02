## Why

`FirstChartMark` (`src/components/charts/FirstChartMark.tsx`) is a component that renders `null` only to run one effect (`markFirstChart()` — the once-per-page-load `tvdash:first-chart` measure). It forces a fragment around `ChartCard`'s children and an extra element in the Dashboard's `SidebarTabs` ratings chart. A hook says the same thing without a fake element. Last of seven sequential changes from `IDEAS.md` → Hooks; covers P3 "`FirstChartMark` as a hook".

## What Changes

- `useFirstChartMark(enabled = true)` (`src/hooks/useFirstChartMark.ts`) runs `markFirstChart()` once after the first commit where `enabled` is true.
- `ChartCard` calls it with `!empty` (today the mark renders only next to a non-empty chart); `SidebarTabs` calls it where the ratings chart renders. `FirstChartMark` is deleted.
- No user-visible behavior changes (`skip_specs`): the `tvdash:first-chart` measure is recorded at the same moment (the first committed non-empty chart).

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- New `src/hooks/useFirstChartMark.ts` (+ test: marks once when enabled, not while disabled, then once it turns true); `ChartCard.tsx`, `src/pages/dashboard/SidebarTabs.tsx`; delete `FirstChartMark.tsx`.
- `loadTiming.test.ts` unchanged (`markFirstChart` stays once-per-page-load).
- Docs: `Claude_History.md` + `CLAUDE.md` if a rule changed (Load timing: `FirstChartMark` → `useFirstChartMark`), `IDEAS.md` (Hooks section empty again), `CHANGELOG.md`, `features.txt`, version 0.4.95.
