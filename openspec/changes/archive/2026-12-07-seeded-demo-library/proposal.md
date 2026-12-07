## Why

The public demo is how the project is shown to anyone else, and its library has 11 hand-written shows (after `clean-public-demo`): the Dashboard's charts, Statistics' tabs and insights, Continue Watching, the picker and the milestones look nearly empty, nothing like the 161-show library the app is built around. One hand-written title ("Cold Case Files") is also a real series. A deterministic generator gives a library of realistic size and spread without hand-writing 150 rows, and without any real show's data. 3 of 4 changes for `docs/IDEAS.md` → `src/demo/` (P2 "A seeded generator for a believable library"); builds on `demo-rows-by-name` (0.4.222) and `clean-public-demo` (0.4.223), and makes `demo-screenshots` (0.4.225) worth taking.

## What Changes

- A seeded generator (a fixed-seed PRNG, no `Math.random` or clock) builds ~150 fictional shows: weighted genres, first-air years over several decades, bell-shaped ratings, runtimes by genre, fictional networks / creators / actors, all known statuses, a watch order (row order) with Last Watched dates on the most recent rows, several seasons in progress (Partial Season), and a share of not-started and completed shows.
- Titles and names come from word lists; the hand-written anchor shows stay (Harbor Lights is used by e2e), "Cold Case Files" is renamed.
- Same output on every run and machine: the demo library is byte-stable, so the `clean-public-demo` test and the build guard stay exact.
- `?data=demo-edge` = the generated library + the edge rows (unchanged).
- No size parameter (scale testing was dropped with the `src/workers/` performance ideas).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `public-demo`: the demo library is of realistic size and spread, fictional, and the same on every build.

## Impact

- New `src/demo/demoLibrary.ts` (generator + word lists, pure) and its test; `src/demo/demoCsv.ts` (anchors + generated rows); `src/demo/demoCsv.test.ts` (expectations still derived from the tables).
- Dev-only chunk and the build script only: the production app bundle is unchanged (checked in `dist`).
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` (demo library) + header, README (demo description, if it gives a size), `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P2 "A seeded generator for a believable library"), version 0.4.224 (`package.json` → the CLAUDE.md lock-file command).
