## 1. Logic

- [x] 1.1 `hasNewEpisodes(s)` in `src/utils/progress.ts` + `progress.test.ts` (both known and after; same day; before; either null)

## 2. Dashboard

- [x] 2.1 `DashboardPage.tsx`: memo the count over every in-progress kept show (`toWatch`), pass `newCount` to `ContinueWatching`
- [x] 2.2 `ContinueWatching.tsx`: "New episodes" tag (semantic color helper, padding longhands) next to the Returning tag; `ariaLabel` with ", new episodes"; header "· N with new episodes" when N > 0 (`countLabel`); the existing Returning tag's `padding: '0 4px'` shorthand → longhands
- [ ] 2.3 Dashboard skeleton: confirm the header height is unchanged (the count wraps inside the existing row)

## 3. Demo

- [x] 3.1 `demoLibrary.ts`: ≥ 1 in-progress show with Last Watched before its Last Episode Air Date (dates still ≤ `DEMO_TODAY`); pin in `demoLibrary.test.ts`; `demoCsv.test.ts` date-agreement test still green

## 4. Tests

- [x] 4.1 `ContinueWatching` jsdom test: tag + accessible name for a new-episodes row; header count; no count at 0
- [x] 4.2 e2e `dashboard.spec.ts`: a `TEST_CSV` in-progress row with Last Watched before its last episode → the tag and header count on the Dashboard

## 5. Docs & ship

- [ ] 5.1 Verify (targeted): `progress.test.ts`, the ContinueWatching / DashboardPage tests, `src/demo` tests, e2e `dashboard.spec` + `data-source` `?data=demo`; lint, `tsc -b`, format check
- [ ] 5.2 `npm run screenshots` if the Dashboard shots changed; README, `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md`, `docs/IDEAS.md` (remove `dashboard/` P2 "New episodes on Continue Watching"; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
