## 1. Generator

- [x] 1.1 New `src/demo/demoLibrary.ts`: mulberry32 + helpers (`pick`, `weighted`, `int`, `normal`, `chance`), constant seed and `DEMO_TODAY`; word lists (titles, first / last names, networks, per-genre keywords)
- [x] 1.2 `generateDemoShows(seed, count)` → header-keyed records built consistently (design: seasons / episodes / watched prefix / Partial Season / runtime watched / status rules), unique names, TV IDs from 1000
- [x] 1.3 Watch order + Last Watched dates on the last ~40 rows (non-decreasing toward the end), ~12 in progress, ~25 not started

## 2. Demo library

- [x] 2.1 `src/demo/demoCsv.ts`: anchors (TV IDs 101–112, "Cold Case Files" → "Cold Trail") then ~140 generated rows; `DEMO_EDGE_CSV` = that + the edge rows; header comment updated
- [x] 2.2 Look at `?data=demo` in dev (Dashboard, Shows, Statistics tabs, picker, milestones) and tune weights until it reads like a real library; note what was tuned in CHANGELOG

## 3. Tests

- [x] 3.1 New `src/demo/demoLibrary.test.ts`: same seed → identical output; ≥ 120 rows; unique TV IDs and names; ≥ 8 genres, ≥ 4 decades, ≥ 5 networks, ≥ 3 languages; rating spread (sd ≥ 0.4); ≥ 8 in progress; Last Watched known on ≥ 20 rows, non-decreasing in row order where known; no title in the famous-title denylist
- [x] 3.2 `src/demo/demoCsv.test.ts` still passes unchanged (clean, all statuses / progress states / reasons)
- [x] 3.3 Byte-stability: `DEMO_CSV` built twice in one process is identical; `npm run build:demo` twice → identical `dist/tv_series.csv` (hash compared)

## 4. Verify & docs

- [x] 4.1 Targeted: `npx vitest run src/demo src/data/tvDataStore.demo.test.ts`; e2e `data-source` demo cases; `npm run build` + grep `dist` for a demo-only string (none); `npm run build:demo`; `npm run lint`; `npm run format:check`
- [x] 4.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` (demo library) + header, README (demo description), `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P2 "A seeded generator for a believable library"), version 0.4.224 (`package.json` → the CLAUDE.md lock-file command)
