## 1. Config

- [x] 1.1 `tsconfig.e2e.json` (~~composite~~, node types, strict flags) ~~+ reference from `tsconfig.json`~~ — standalone, checked by `tsc -p tsconfig.e2e.json` in `npm run build`: the specs import app modules and a composite project must list every compiled file (TS6307); measured 25 errors
- [x] 1.2 Fix the type errors in `e2e/` / Playwright configs
- [x] 1.3 `eslint.config.js` block for `e2e/**` + `playwright*.config.ts`; `lint` script covers them; fix findings

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm run build` (includes the new project), `npm run e2e` smoke
- [x] 2.2 `Claude_History.md` (E2E section: the ad-hoc tsc command removed), `IDEAS.md` (remove Outside `src/` P1 "Type-check + lint `e2e/` in CI"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.166 (`package.json` → the CLAUDE.md lock-file command)
