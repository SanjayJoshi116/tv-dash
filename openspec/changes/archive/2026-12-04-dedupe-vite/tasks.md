## 1. Upgrade

- [x] 1.1 Read Vitest's Vite peer range; check `@vitejs/plugin-react` and `vite-plugin-pwa` support it (stop and record if not)
- [x] 1.2 Bump `vite`, `@vitejs/plugin-react`, `vite-plugin-pwa`; regenerate the lock; `npm ls vite` shows one version
- [x] 1.3 Adapt `vite.config.ts` / `vitest.config.ts` to API changes (custom plugins, PWA options, `build.target`)
- [x] 1.4 Compare the PWA precache manifest and `dist/` file list before / after

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`, `npm run build:pages`, `npm run e2e`, `npm run e2e:pwa`, `npm run e2e:subpath`
- [x] 2.2 `CLAUDE.md` lock-file rule (one Vite tree instead of the esbuild grep), `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Dedupe Vite"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.165 (`package.json` → the CLAUDE.md lock-file command)
