## Why

Watching ~160 shows and hundreds of hours is an achievement the dashboard only shows as raw totals. A small row of milestones (100 shows, 1,000 hours, 10 completed series, a genre fully explored) adds a bit of delight and a sense of progress toward the next one — no timestamps needed. `IDEAS.md` → Pages P3 ("Milestones / badges").

## What Changes

- A "Milestones" row on the Dashboard: earned badges (icon + label, e.g. "100 shows", "1,000 hours") and the next unearned milestone per track with a progress bar ("742 / 1,000 hours").
- Tracks: shows in library (10 / 25 / 50 / 100 / 250 / 500), hours watched (100 / 250 / 500 / 1,000 / 2,500 / 5,000), completed series (1 / 5 / 10 / 25 / 50 / 100), episodes watched (100 / 500 / 1,000 / 2,500 / 5,000 / 10,000), genres explored (a genre with ≥ 5 shows, all completed).
- Only the highest earned badge per track is shown, plus its next step; nothing is stored — everything is recomputed from the CSV.

## Capabilities

### New Capabilities
- `milestones`: tracks, thresholds, which badges show, and next-step progress.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/milestones.ts` (pure: `MILESTONE_TRACKS`, `milestoneProgress(data)`), new `src/pages/dashboard/Milestones.tsx`.
- Colors from `Theme` (`star` for earned icons, `token.colorPrimary` for progress) — no hardcoded hexes.
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
