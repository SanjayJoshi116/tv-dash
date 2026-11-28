## Why

With dozens of not-started and half-finished shows, picking what to watch tonight is the actual decision the user faces — and the dashboard only lists candidates. A lightweight "What should I watch?" picker turns the library into a suggestion with one click. `IDEAS.md` → Pages P3 ("What should I watch?" picker).

## What Changes

- Dashboard gets a "What should I watch?" button that opens a small dialog suggesting one show: poster, name, rating, genres, progress (or "Not started"), time left when known, and an "Open show" action.
- Candidates are not-started and in-progress shows (completed shows never). The pick is random but weighted toward higher-rated shows; shows with unknown rating get a neutral weight.
- Optional mood chips (genres present among the candidates) and a "Continue / Start new / Either" choice narrow the pool. "Pick again" re-rolls without repeating the previous suggestion while alternatives exist.
- No candidates (everything finished, or filters exclude all) → a friendly message instead of a pick.

## Capabilities

### New Capabilities
- `watch-picker`: candidate pool, weighting, narrowing, re-roll and empty behavior.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/picker.ts`: `pickerCandidates(data, opts)`, `pickWeighted(candidates, random, exclude?)` (pure; `random` injected for tests).
- New `src/pages/dashboard/WatchPicker.tsx` (antd `Modal`, chips, actions); `DashboardPage` button.
- Uses `progressOf` (`add-progress-filter`), `minutesLeft` (`add-time-left`), the `dashboard/` split (`refactor-page-structure`).
- Docs: `CLAUDE.md` (Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
