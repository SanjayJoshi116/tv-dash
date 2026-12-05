## Why

There is no live demo: the real CSV is private, so the README can only show static screenshots. The sub-path build exists (`build:pages`, `e2e:subpath`); only the workflow and a demo CSV step are missing. 22 of 23 changes for `docs/IDEAS.md` → Outside `src/`.

## What Changes

- A GitHub Pages workflow (`actions/deploy-pages`) on pushes to `main`: builds with `build:pages` and writes the synthetic demo library (the dev demo set) as `dist/tv_series.csv`.
- The real `public/tv_series.csv` is never part of the deployed site.
- README gets the live demo link; screenshots can be regenerated from the demo (`?theme=`).
- Visitors can still open their own CSV from the Data panel.

## Capabilities

### New Capabilities
- `public-demo`: see `specs/public-demo/spec.md`

### Modified Capabilities
<!-- none -->

## Impact

- New `.github/workflows/pages.yml`, new `scripts/write-demo-csv.mjs` (from `src/demo/demoCsv.ts`), README, `docs/Claude_History.md`.
- Docs: `docs/Claude_History.md`, `docs/IDEAS.md` (remove Outside `src/` P3 "Public demo deploy"), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", version 0.4.187 (`package.json` → the CLAUDE.md lock-file command)
