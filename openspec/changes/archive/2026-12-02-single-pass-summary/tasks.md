## 1. Summary

- [x] 1.1 `summary.ts`: `summarize(data)` one loop, WeakMap cache; shared `rank(map, n)` (count desc, then name)
- [x] 1.2 `derive.ts`: totals + distributions delegate to it; `countBy` stays for ad-hoc pickers
- [x] 1.3 `summary.test.ts`: equivalence with reference implementations (fixture + generated 2k rows), cache hit on the same array, new array → new summary

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`; e2e `dashboard`, `statistics`
- [x] 2.2 `Claude_History.md` (derive.ts), `IDEAS.md` (remove Utils P3 "Single-pass library summary"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.117
