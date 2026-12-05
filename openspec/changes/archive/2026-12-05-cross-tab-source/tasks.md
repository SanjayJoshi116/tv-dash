## 1. Channel

- [x] 1.1 `src/utils/dataChannel.ts` (types, guard, post / subscribe, no-op without BroadcastChannel) + tests; move `FakeChannel` to a fixture and reuse it in `PersonalProvider.idb.test.tsx`
- [x] 1.2 Store posts after successful remember / delete / text write
- [x] 1.3 Store handles incoming: `sourceOffer` meta + accept / dismiss; `site-saved` adoption from IndexedDB (epoch-checked, newer only)
- [x] 1.4 Store tests (two stores, one fake channel)

## 2. UI

- [x] 2.1 Source-offer notice in `AppLayout`; DOM test

## 3. Verify & docs

- [x] 3.1 e2e with `newTab()`: open a file in tab 1 → tab 2 offers and accepts; refresh in tab 1 → tab 2 adopts
- [x] 3.2 (2026-12-05, with 0.4.202 + its /simplify and code-review fixes: `tsc -b`, the targeted unit tests (18 files, 260 tests: `src/data` incl. the model test, `src/context`, shrink guard, parser, notices, Refresh button, ShowCard, colors), `App.test.tsx` (16), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (no demo chunk in `dist/assets`), e2e `data-source` + `data-cache` + `data-source-follow` + `real-csv` (20) and `e2e:subpath` (9) pass; not run: the full `npm run test` (coverage floors) and `npm run analyze`) `npm run lint`, `npm run test`, targeted e2e
- [x] 3.3 README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Tabs agree on the source"), version 0.4.201 (`package.json` → the CLAUDE.md lock-file command)
