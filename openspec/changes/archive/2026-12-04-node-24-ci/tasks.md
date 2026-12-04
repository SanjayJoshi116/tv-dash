## 1. Toolchain

- [x] 1.1 Add `.nvmrc` (`24`); `ci.yml` both jobs `node-version-file: .nvmrc`
- [x] 1.2 `package.json` `"engines": { "node": ">=24" }`
- [x] 1.3 Regenerate the lock with `npx -y npm@11 install`; `npm ci` succeeds locally; ~~`grep vitest/node_modules/esbuild package-lock.json` hits~~ — npm 11 drops the nested optional-peer esbuild entries (514 lock lines) and `npm ci` (Node 24.20's bundled npm 11.19.0, clean copy) accepts the lock, so the grep is obsolete; the rule's check becomes "`npm ci` succeeds"

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (smoke subset)
- [x] 2.2 `CLAUDE.md` lock-file rule (`npm@11`), README setup, `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Node 20 is EOL (April 2026)"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.164 (`package.json` → the CLAUDE.md lock-file command)
