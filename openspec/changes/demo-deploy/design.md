## Decisions

- **Demo CSV written at build time** by a Node script that imports `src/demo/demoCsv.ts` via `tsx`/`vite-node` (or a tiny esbuild bundle) and writes `dist/tv_series.csv` after `build:pages`; the repo never stores the generated file.
- **`public/tv_series.csv` is gitignored**, so CI has none; the script overwrites `dist/tv_series.csv` anyway as a second guard.
- **Deploy only from `main`**, after the CI workflow succeeds (`workflow_run`), with `pages: write` + `id-token: write` permissions only in that job.

## Notes from apply (0.4.187)

- The demo CSV script uses Vite's `runnerImport` (Vite 8, already a dependency) instead of `tsx` / `vite-node`.
- `npm run build:demo` = `build:pages` + the script; the workflow adds a no-personal-data check before upload.

## Risks / Trade-offs

- [Demo CSV generator pulls dev-only code] → it reads only `demoCsv.ts` (pure data).
