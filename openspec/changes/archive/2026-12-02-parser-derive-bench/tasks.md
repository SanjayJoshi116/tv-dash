## 1. Bench

- [x] 1.1 `package.json` `"bench": "vitest bench --run"`; lint fence exempts `*.bench.*`
- [x] 1.2 `parseSeriesCsv.bench.ts` (1k / 10k / 50k rows), `derive.bench.ts` (`summarize` + Dashboard / Statistics set)
- [x] 1.3 `npm test` does not pick up bench files

## 2. Decide the threshold

- [x] 2.1 Run `npm run bench`; record numbers (CPU, Node) in `Claude_History.md`
- [x] 2.2 Apply the 50 ms / 2× rule to `WORKER_MIN_CHARS`; update `parseCsvAsync.test.ts` if it changes

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`
- [x] 3.2 `CLAUDE.md` Commands (`npm run bench`), `Claude_History.md`, `IDEAS.md` (remove Utils P3 "`vitest bench`"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.118
