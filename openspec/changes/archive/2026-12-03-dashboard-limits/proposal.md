## Why

How many items each list shows is scattered as bare literals: `slice(0, 3)` Recently Watched, `6` Favorites / Top Genres (and Continue Watching), `8` Not Started in `DashboardPage.tsx`; `15` actors / `20` keywords in `ShowDetailPage.tsx` (each repeated in a "+N more" check). Nothing documents them or keeps the pair in sync. 10 of 13 changes for `IDEAS.md` → Constants; covers P3 "Named Dashboard limits".

## What Changes

- `DASHBOARD_SECTIONS` rows gain an optional `limit` (recent 3, continue 6, favorites 6, tabs 6 — top genres, notStarted 8); `sectionLimit(id)` reads it. `DashboardPage` uses it instead of literals.
- `SHOW_DETAIL_LIMITS = { actors: 15, keywords: 20 }` in `constants/layout.ts`; `ShowDetailPage` uses it for both the slice and the "+N more" check.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/pages/dashboard/sections.ts` (+ test), `src/pages/DashboardPage.tsx`, `src/pages/ShowDetailPage.tsx`, `src/constants/layout.ts`. Skeletons whose placeholder counts mirror these limits read the same constants.
- Docs: `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P3 "Named Dashboard limits"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.143 (`package.json` → `npx -y npm@10 install`)
