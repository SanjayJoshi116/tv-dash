## Why

Season checkboxes can't express "halfway through S3", so `Episodes Watched` and runtime watched are wrong for the season in progress. 18 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- The generator's season panel lets the user enter episodes watched for one season in progress; it is stored in a new optional `Partial Season` column as `S<season>:<episodes>/<season episode count>` (e.g. `S3:5/8`; the count is left out when TMDB doesn't give it: `S3:5`).
- `Episodes Watched` and runtime watched include the partial season exactly.
- The app parses `Partial Season` (optional; malformed → unknown + notice) and Show Detail shows "S3 · 5 of 8 episodes" for it; the next-season logic treats that season as not finished.

## Capabilities

### New Capabilities
- `episode-progress`: see `specs/episode-progress/spec.md`

### Modified Capabilities
<!-- none -->

## Impact

- Generator (season panel, row math, `FIELDNAMES`), `CSV_COLUMNS`, `types/series.ts`, `derive.ts` (`nextSeason`), Show Detail, export, fixtures; tests.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Episode-level progress"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.183 (`package.json` → the CLAUDE.md lock-file command)
