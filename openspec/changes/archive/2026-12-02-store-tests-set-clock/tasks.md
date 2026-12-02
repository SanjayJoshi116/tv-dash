## 1. Tests

- [x] 1.1 `refresh with an unchanged CSV` and `conditional refresh`: replace the 5 ms sleep with `vi.setSystemTime(firstLoaded + 1000)`; assert the exact new `loadedAt`
- [x] 1.2 `vi.useRealTimers()` in the file's `afterEach`
- [x] 1.3 Grep `setTimeout(r,` in `src/data/*.test.ts`: only the commented macrotask hop (refreshLocal reaching the file read) and the localQueue `pause` remain

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test` (store test files)
- [x] 2.2 `Claude_History.md` (Tests), `IDEAS.md` (remove Hooks P3 "An injectable clock…"; Hooks has no open ideas; "Last updated"), `CHANGELOG.md`, `features.txt`, version 0.4.103
