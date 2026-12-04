## 1. Analyze

- [x] 1.1 `rollup-plugin-visualizer` behind `ANALYZE=1`; `npm run analyze`; record the top modules per chunk

## 2. Split & budget

- [x] 2.1 `manualChunks` (vendor-react / vendor-antd / vendor-charts); compare first-load JS before / after
- [x] 2.2 `bundle-budget.json` + `scripts/bundle-budget.mjs`; CI step after build

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e:pwa`, `npm run e2e:subpath`
- [x] 3.2 `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Bundle budget"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.172 (`package.json` → the CLAUDE.md lock-file command)
