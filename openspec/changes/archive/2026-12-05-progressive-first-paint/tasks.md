## 1. Gate

- [x] 1.1 Bench: 50k-row generated CSV, response → first paint (worker / main), current version; record in CHANGELOG
- [x] 1.2 (passed: 50k rows = 2 211 ms main-thread mean > 1000 ms → section 2 done) Decide: ≤ 1000 ms → stop here, mark the change measured-and-rejected, remove the idea from IDEAS with the numbers, skip section 2

## 2. Partial publish (only if the gate passes)

- [x] 2.1 Chunked driver partial callbacks (coordinate with `src/workers/` P2 streaming); tests
- [x] 2.2 Store: partial publish on first load only, `partial` meta, final replaces; warnings / diff / guard on final only; store tests
- [x] 2.3 Pages: "Loading more…" hint; aggregates wait for final; skeletons unchanged

## 3. Verify & docs

- [x] 3.1 (verified 2026-12-05 with 0.4.209 — see CHANGELOG) `npm run lint`, `npm run test`, `npm run bench`, targeted e2e
- [x] 3.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Progressive first paint for a big site CSV"; update the `src/workers/` pointer), version 0.4.208 (`package.json` → the CLAUDE.md lock-file command)
