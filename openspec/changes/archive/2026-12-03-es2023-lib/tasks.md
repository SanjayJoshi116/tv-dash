## 1. Compiler and build

- [x] 1.1 `tsconfig.json` `target` / `lib` → `ES2023`; `npx tsc -b` green
- [x] 1.2 `vite.config.ts` `build.target` browser floor (+ comment); `npm run build` green; check CI `node-version` ≥ 20

## 2. Use the methods

- [x] 2.1 Rewrite copy-then-sort / copy-then-reverse sites to `toSorted` / `toReversed` (`recentFirst` = `data.toReversed()`); `.at(-1)` / `findLast` where clearer
- [x] 2.2 `eslint.config.js`: fence spread-then-sort → "use toSorted"

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 README supported browsers
- [x] 3.3 `Claude_History.md` (browser floor), `IDEAS.md` (remove Types P2 "Bump lib / target"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.148 (`package.json` → `npx -y npm@10 install`)
