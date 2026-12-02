## 1. Store type

- [x] 1.1 `TvDataStore` without `whenIdle`; `TestableTvDataStore` with it; `createTvDataStore(): TestableTvDataStore`, `getAppTvDataStore(): TvDataStore`
- [x] 1.2 `TvDataProvider.test.tsx`'s hand-built store drops its `whenIdle` stub; tests typing a store as `TvDataStore` that call `whenIdle` switch to `TestableTvDataStore`

## 2. Lint fence

- [x] 2.1 `eslint.config.js`: `no-restricted-imports` block for non-test `src` files (`resetBreakpointStores`, `writeLocalSource`, `createTvDataStore`, each with a message naming the app-side API)
- [x] 2.2 Check: a temporary violating import (relative `../utils/csvCache` and `./csvCache` spellings) in an app file fails lint; tests / fixtures importing them pass; remove the temporary import
- [x] 2.3 Export comments in `breakpointStore.ts`, `csvCache.ts`, `tvDataStore.ts` point at the fence

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npx tsc -b`, `npm test`, `npm run build`
- [x] 3.2 `CLAUDE.md` (Tests: test-only helpers are lint-fenced / `TestableTvDataStore`), `Claude_History.md`, `IDEAS.md` (remove Hooks P3 "Test-only members…"), `CHANGELOG.md`, `features.txt`, version 0.4.102
