## Why

Favorites (v0.4.71) are a mark on cards and a Shows filter, but the Dashboard — the page you land on — ignores them, and "What should I watch?" treats a show you love like any other. Second of five sequential changes from `IDEAS.md` → Context; covers P2 "Favorites on the Dashboard". Shows each favorite's own rating, which `use-personal-ratings` made visible across the app.

## What Changes

- A **Favorites** Dashboard section (main column, after Recently Watched): your favorite shows, most recently watched first, up to six, each a show link with poster, progress and your rating when set; "View all" opens Shows filtered to favorites. Not shown when you have no favorites. It's part of the customizable layout (hide / move / reset), and existing saved layouts get it in its default place.
- **What should I watch?** weights favorites up (twice as likely as an otherwise equal show) and offers a **Favorites only** toggle among its restrictions; a favorite suggestion shows a heart.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dashboard-layout`: the section list gains Favorites (shown only with favorites; inserted into saved layouts).
- `watch-picker`: favorites are weighted up and can be the only candidates.

## Impact

- `src/pages/dashboard/sections.ts` (new row), new `src/pages/dashboard/FavoritesSection.tsx`, `src/pages/DashboardPage.tsx` (memo + renderer), `src/utils/picker.ts` (`favorite` weight factor + `favoritesOnly` option), `src/pages/dashboard/WatchPicker.tsx` (toggle `#picker-favorites`, heart), `src/utils/showsLink.ts` (`mine` input), `DashboardSkeleton` unchanged (sections render after data).
- Tests: `picker.test.ts`, `dashboardLayout.test.ts`, `showsLink.test.ts`; e2e `dashboard.spec.ts` / `personal.spec.ts`.
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.73.
