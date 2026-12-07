## 1. Demo sets

- [x] 1.1 `src/demo/demoCsv.ts`: remove the broken record from the clean rows; add a Planned and a Pilot show (not started); export `DEMO_CSV` (clean) and `DEMO_EDGE_CSV` (clean + edge rows: the field-count record and one row per `NOTICE_REASONS` entry, TV IDs 900+, names "Edge · …"); update the file's header comment
- [x] 1.2 `src/data/demoSource.ts`: accept `demo` and `demo-edge` inside the `import.meta.env.DEV &&` condition (design); load the matching export; update the comment
- [x] 1.3 `npm run build`: grep `dist` for a demo-only string (e.g. "Harbor Lights") — none

## 2. Tests and guard

- [x] 2.1 New `src/demo/demoCsv.test.ts`: clean set → no warnings; every `KNOWN_STATUSES` value; every progress state; Last Watched and Partial Season each known on one row and unknown on another; edge set → exactly one `field-count` skip and each `NOTICE_REASONS` reason exactly once, the clean rows all kept
- [x] 2.2 `scripts/write-demo-csv.mjs`: parse the set with `parseSeriesCsv` (module runner) and exit 1 listing the warnings if there are any
- [x] 2.3 Prove both bite: temporarily put the broken record back in the clean set → 2.1 fails and `node scripts/write-demo-csv.mjs` exits 1; restore
- [x] 2.4 `e2e/data-source.spec.ts`: `?data=demo-edge` on the dev server shows the warning banner (reuse the existing demo case's helpers)

## 3. Verify & docs

- [x] 3.1 Targeted: `npx vitest run src/demo src/data/tvDataStore.demo.test.ts`; e2e `data-source` demo cases; `npm run build:demo` (writes the clean set, no warning); `npm run lint`; `npm run format:check`
- [x] 3.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` (dev demo sets) + header, README (the `?data=demo` sentence in "Use your own CSV" + the `demoCsv.ts` tree line: add `?data=demo-edge`), `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P1 "A clean public demo, and a test that parses it"), version 0.4.223 (`package.json` → the CLAUDE.md lock-file command)
