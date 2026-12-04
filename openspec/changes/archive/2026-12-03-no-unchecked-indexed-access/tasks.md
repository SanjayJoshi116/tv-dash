## 1. Flag and helpers

- [x] 1.1 `tsconfig.json` `noUncheckedIndexedAccess`; `paletteAt` + RGB / Lab tuple types in `utils/color.ts`
- [x] 1.2 `eslint.config.js`: `no-non-null-assertion` in app code

## 2. Fix app code

- [x] 2.1 `color.ts`, `posterColor.ts`, `fuzzy.ts` (bench before / after; ≤ 10 % slower)
- [x] 2.2 `derive.ts` (`topGenreByWatchTime` empty), `insights.ts`, `dashboardLayout.ts`, `picker.ts`, `suggestions.ts`, `parseSeriesCsv.ts`
- [x] 2.3 Components: `StatsBar`, `chartTable`, chart cards, others; unit test per real edge-case fix

## 3. Fix tests

- [x] 3.1 Test-side `at(arr, i)` helper in an existing fixture; remaining test errors

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run bench` (fuzzy / poster color)
- [x] 4.2 `CLAUDE.md` (no `!` in app code; palette index via `paletteAt`), `Claude_History.md`, `IDEAS.md` (remove Types P2 "noUncheckedIndexedAccess"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.155 (`package.json` → `npx -y npm@10 install`)
