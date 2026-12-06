## 1. Codecs

- [x] 1.1 Snapshot tests of today's `showsLink` / `drillTo` outputs (before touching them)
- [x] 1.2 `src/routes/search.ts`: `Codec`, `SEARCH_CODECS` (shows, statistics), `pageLink`; tests (defaults omitted, canonical order, round trip)
- [x] 1.3 `paths.ts`: `StatsTo`, branded `ShowsTo`; `types.test.ts` must-not-compile cases

## 2. Consumers

- [x] 2.1 `showsLink` and `drillTo` over `pageLink` (snapshots unchanged)
- [x] 2.2 `StatisticsPage` reads / canonicalizes through the codec; `ShowsPage` reads through it

## 3. Verify & docs

- [x] 3.1 lint, `tsc -b`, the touched files' tests; e2e `shows-url` + `statistics` — verified 2026-12-06 (0.4.218 targeted unit + e2e incl. `e2e:subpath`; 0.4.219 rerun, lint + `tsc -b` green after the `KeptPage.tsx` lint fix)
- [x] 3.2 README (if user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated"; `CLAUDE.md` ("links with page state: `pageLink`"); `docs/IDEAS.md` (remove P2 "Typed search params per page"); version 0.4.212
