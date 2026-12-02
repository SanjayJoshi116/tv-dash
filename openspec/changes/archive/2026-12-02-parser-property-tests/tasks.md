## 1. Dependency

- [x] 1.1 `npm i -D fast-check`, then `npx -y npm@10 install`; `grep vitest/node_modules/esbuild package-lock.json` hits

## 2. Properties

- [x] 2.1 `parseSeriesCsv.property.test.ts`: arbitraries per column kind; properties 1–7 from the design; global seed / runs with env override
- [x] 2.2 Time check: file runs < 2 s locally
- [x] 2.3 Counterexamples found → fix + example test, or `BUG_BACKLOG.md` entry

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `Claude_History.md` (Tests), `IDEAS.md` (remove Utils P2 "Property-based parser tests"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.115
