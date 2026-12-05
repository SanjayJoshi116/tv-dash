## 1. React 19

- [x] 1.1 Bump react / react-dom / types (+ antd / router compat); fix breaks; full unit + e2e + pwa + subpath

## 2. Recharts 3

- [x] 2.1 Bump recharts; fix chart props / types / tooltips; Statistics screenshots + chart tables before / after match

## 3. Gate

- [x] 3.1 All suites green and charts unchanged → keep; otherwise revert the failing step and record why

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run e2e:pwa`, `npm run e2e:subpath`
- [x] 4.2 `CLAUDE.md` React rules if they change, `docs/Claude_History.md`, `docs/IDEAS.md` (remove Outside `src/` P2 "React 19 / Recharts 3"), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", version 0.4.189 (`package.json` → the CLAUDE.md lock-file command)
