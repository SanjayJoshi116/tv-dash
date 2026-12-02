## 1. Maps

- [x] 1.1 `milestones.ts` counts → `Map`; `personal.ts` `deletions` → `Map`; remaining `derive.ts` CSV-keyed totals → `Map`
- [x] 1.2 Tests with `constructor` / `__proto__` / `toString` keys for each converted function
- [x] 1.3 Grep `Object.create(null)` in `src`: only persisted personal shapes remain; `lookup.ts` comment says when to use it

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`
- [x] 2.2 `CLAUDE.md` Shared helpers rule (Maps for CSV-keyed runtime maps), `Claude_History.md`, `IDEAS.md` (remove Utils P3 "`lookup` → `Map`"; Utils has no open ideas; "Last updated"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.119
