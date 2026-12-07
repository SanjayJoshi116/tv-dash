## Context

After `demo-rows-by-name` (0.4.222) a demo row is a record keyed by CSV header, so any cell can be set. `demoBoot` (`src/data/demoSource.ts`) loads `DEMO_CSV` behind `if (import.meta.env.DEV && new URLSearchParams(…).get('data') === 'demo')`; the comment there says only a literal `false && …` at that `if` lets Vite 8 drop the demo chunk from production. Today's set: 9 kept rows (statuses Returning Series, Ended, Canceled, In Production; no Planned / Pilot) + the broken record 109. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** a warning-free public library; the edge cases still one URL away in dev; the real sets parsed in a unit test; a build-time guard.
**Non-Goals:** a bigger or generated library (`seeded-demo-library`, 0.4.224); scenario switching in the Data panel (dropped in the 2026-12-06 feasibility pass).

## Decisions

- **Two exports from the same module**: `DEMO_CSV` (clean) and `DEMO_EDGE_CSV` = the clean rows + the edge rows. One chunk, one dynamic import; no third set.
- **The gate keeps its shape**: the parameter check stays inline in the `if` after `import.meta.env.DEV &&` — two literal comparisons, `import.meta.env.DEV && (p === 'demo' || p === 'demo-edge')` with `p` read inline (no helper function, which Vite 8 doesn't inline). Production still sees `false && …` and drops the chunk; verified by building and grepping `dist` for a demo-only string (e.g. "Harbor Lights").
- **Edge rows, one per reason** (`NOTICE_REASONS` in `parseSeriesCsv.ts`): episodes watched > total (`episodes-over-total`); a watched season beyond the season count (`season-over-count`); a negative value in a `NON_NEGATIVE` column (`negative-value`); First Air Date `2019-13-40` (`bad-date`); Last Watched `yesterday` (`bad-last-watched`); an unreadable Partial Season such as `S?` (`bad-partial-season`); a poster on a non-TMDB host (`unsafe-poster`). Plus the field-count record (skip). Each edge row has its own TV ID range (900+) and a name saying what it shows ("Edge · Bad date"), so the banner's details are readable.
- **Clean set additions**: a Planned and a Pilot show (not started, unknown ratings allowed — `null` is not a notice), so all `KNOWN_STATUSES` appear; one row keeps Last Watched / Partial Season known and another unknown (already true; pinned by the test).
- **`demoCsv.test.ts` derives its expectations from the tables**, not literals: every `KNOWN_STATUSES` value, every progress state via `utils/progress.ts`, every reason in `NOTICE_REASONS` exactly once in the edge set, `SKIP_REASONS` `field-count` once. A new status or reason then fails the test until the demo covers it — intended.
- **Build guard in `write-demo-csv.mjs`**: load `parseSeriesCsv` through the same module runner and exit 1 with the warnings' messages if any. Cheap (the set is small) and it guards the deploy even if someone skips the unit tests.
- **`tvDataStore.demo.test.ts` stays as is** (it tests the store's handling of an unparseable demo, with a mock); the store's `?data=demo-edge` path is covered by one e2e assertion (banner visible), not a new unit case.

## Risks / Trade-offs

- [Any rewrite of the condition stops Vite from dropping the chunk] → the `dist` grep in tasks catches it before release.
- [The public demo changes look (two new shows)] → intended; no e2e case counts demo shows.
- [The derived-expectation test fails when the parser gains a reason] → by design: the demo must show every reason in the edge set.
