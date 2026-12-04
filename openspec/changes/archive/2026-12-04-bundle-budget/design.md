## Context

Route pages are lazy (`lazyPage`), the shell is in `index-*.js`; the PWA precaches all built JS.

## Goals / Non-Goals

**Goals:** stable vendor chunks (better caching across deploys), a budget that catches regressions.
**Non-Goals:** replacing antd / recharts, tree-shaking antd icons further.

## Decisions

- **Budgets per chunk name pattern**, gzip bytes, set at measured size + 10 %; the script prints a table and the over-budget chunks.
- **Visualizer is opt-in** (`ANALYZE=1`) so normal builds don't write `stats.html`.
- **Charts must not reach the Dashboard chunk except Recharts already used there** (`SidebarTabs` ratings chart): the budget for `DashboardPage-*` enforces it.

## Risks / Trade-offs

- [manualChunks creates circular-chunk warnings or a larger initial load] → compare first-load JS before / after; keep only splits that don't grow the initial route.
