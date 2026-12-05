## 1. Demo data

- [x] 1.1 `scripts/write-demo-csv.mjs` writes `dist/tv_series.csv` from the demo set; local `build:pages` + script + preview works

## 2. Workflow

- [x] 2.1 `.github/workflows/pages.yml` (after CI on main; build:pages, demo CSV, upload-pages-artifact, deploy-pages)

## 3. Verify & docs

- [x] 3.1 `npm run build:pages`, `npm run e2e:subpath` against the demo output
- [x] 3.2 README (demo link), `docs/Claude_History.md`, `docs/IDEAS.md` (remove Outside `src/` P3 "Public demo deploy"), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", version 0.4.187 (`package.json` → the CLAUDE.md lock-file command)
- [x] 3.3 After the push to main: first deploy reachable
