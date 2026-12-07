## Why

The demo set keeps one broken record on purpose (`'109,Broken Row,en'`, to show the warning banner), and since 0.4.187 that set is the public site's library: every visitor's first view of the live demo is a "skipped record" warning, as if the app had failed on its own data. Nothing depends on that record (the one e2e demo case checks Harbor Lights and the disabled Refresh button). Separately, the real demo set is never parsed in a test: `tvDataStore.demo.test.ts` mocks `DEMO_CSV`, and `write-demo-csv.mjs` only checks for a newline, so a stricter parser or a new column could empty the live demo with CI green. 2 of 4 changes for `docs/IDEAS.md` → `src/demo/` (P1 "A clean public demo, and a test that parses it"); builds on `demo-rows-by-name` (0.4.222).

## What Changes

- The public demo library (`DEMO_CSV`) loads with no warnings at all, and covers every known status (adds Planned and Pilot) and every progress state.
- The edge cases move to a dev-only second set, `?data=demo-edge`: the demo rows plus the broken record and one row per notice reason (episodes over total, season over count, negative value, unreadable First Air Date / Last Watched / Partial Season, unsafe poster), so the warning banner and its notices can still be seen in dev.
- New `src/demo/demoCsv.test.ts` parses the real sets: the clean set has no warnings and covers the statuses, progress states and both known / unknown values of each optional column; the edge set gives exactly its intended skip and notices.
- `write-demo-csv.mjs` refuses to write a demo library that has warnings (a second guard at build time).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `public-demo`: the published demo library loads without warnings.
- `local-csv-source`: "Demo data in development" gains a second dev-only set, `?data=demo-edge`, with the edge cases.

## Impact

- `src/demo/demoCsv.ts` (clean set + `DEMO_EDGE_CSV`), `src/data/demoSource.ts` (the parameter, inside the existing `import.meta.env.DEV &&` gate), `scripts/write-demo-csv.mjs` (warning check), new `src/demo/demoCsv.test.ts`, `src/data/tvDataStore.demo.test.ts` (an edge-set case if needed), `e2e/data-source.spec.ts` (one `?data=demo-edge` assertion: banner shown).
- Production bundle unchanged: the demo chunk stays dev-only (checked in the build output).
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` (dev demo sets), README (if it mentions `?data=demo`), `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P1), version 0.4.223 (`package.json` → the CLAUDE.md lock-file command).
