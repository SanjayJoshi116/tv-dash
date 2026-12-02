## 1. format.ts

- [x] 1.1 `src/utils/format.ts`: `LOCALE`, moved `formatRating`, `formatRuntime`, `truncate`, `relativeTime`, `formatDate`; new `formatCount`, `formatCompact`, `formatDuration`
- [x] 1.2 Delete `relativeTime.ts`; remove moved functions from `derive.ts`; update every import (no re-exports)
- [x] 1.3 `format.test.ts`: moved cases + `formatDuration` (1439 / 1440 / 18720 / 18750 min), `formatCompact`, `formatCount` under a stubbed German `navigator.language`, `relativeTime` boundaries

## 2. Call sites

- [x] 2.1 Replace bare `toLocaleString()` (`StatCard`, `StatsBar`, `ShowDetailPage` vote count) with `formatCount`; grep shows none left
- [x] 2.2 `formatDuration` for per-show totals: Show Detail time watched / time left, Continue Watching time left; chart axis `tickFormatter` → `formatCompact` for ≥ 10,000; `chartTable.tsx` → `formatCount`
- [x] 2.3 Update component / page tests for the new text

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run e2e` (`time-left`, `show-detail`, `shell` "Loaded just now")
- [x] 3.2 `CLAUDE.md` Shared helpers (format.ts; no bare `toLocaleString()`), `Claude_History.md`, `IDEAS.md` (remove Utils P2 "`format.ts` split"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.110
