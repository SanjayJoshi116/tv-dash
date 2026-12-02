## 1. Helpers

- [x] 1.1 `format.ts`: `countLabel`, `formatDurationAxis`; move in `formatBytes`, `formatLoadTiming` (+ their tests into `format.test.ts`)
- [x] 1.2 Tests: `countLabel(1, …)`, `(0, …)`, `(1234, …)`; axis 59 min / 300 min / 18,720 min

## 2. Call sites

- [x] 2.1 `derive.ts` `showCount` / `episodesLabel`; `CsvWarningBanner` `rows()` + reason summary; `FilterBar` result + close-match labels; `ShowDetailPage` episodes left; `milestones.ts`; also found: pie / sidebar / chart tooltips, Shows pagination, Statistics scope summary + export label, Watch Picker, `showAccessibleName`
- [x] 2.2 `chartTable.tsx` Top 10 by Watch Time axis → `formatDurationAxis`
- [x] 2.3 `grep` for remaining `=== 1 ?` plural ternaries in `src/` (non-test) — none left outside `format.ts`

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`; e2e `shows`, `statistics`, `csv-warnings`, `show-detail`
- [x] 3.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "One label policy in `format.ts`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.122 (`package.json` → `npx -y npm@10 install`); `CLAUDE.md` Shared helpers: add `countLabel` to the format line if it fits
