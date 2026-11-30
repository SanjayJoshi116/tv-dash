## Why

The Dashboard now has around ten sections (stats, milestones, insights, highlights, Continue Watching, Recently Watched, Top Genres / Status / Ratings tabs, Not Started, Explore). Not everyone wants all of them, or in this order. With sections split into units (`refactor-page-structure`) hiding and reordering is mostly a saved list. `IDEAS.md` → Pages P3 ("Customizable Dashboard").

## What Changes

- A "Customize" button on the Dashboard opens a panel listing every section with a show / hide switch and move up / move down buttons, plus "Reset to default".
- Sections keep their column (main / side) on wide screens; order is per column. On narrow screens the columns stack as today.
- The layout is saved (`dashboardLayout`) and restored; corrupt or partial saved layouts are repaired (unknown sections dropped, duplicates removed, sections added by a later version appended visible in their default position).
- If every section is hidden, the Dashboard shows a message with a button to open Customize.

## Capabilities

### New Capabilities
- `dashboard-layout`: section visibility / order, persistence and repair, empty state.

### Modified Capabilities
<!-- none -->

## Impact

- `src/pages/dashboard/sections.ts` (`DASHBOARD_SECTIONS` table: id, label, column, default order, render key), `src/utils/dashboardLayout.ts` (`parseDashboardLayout`, `moveSection`, pure + tested), new `src/pages/dashboard/CustomizeDrawer.tsx`, `DashboardPage` renders from the table.
- `saveSetting('dashboardLayout', …)`; `resetSettings` already clears `tvdash-settings`, so `?reset` covers it.
- Depends on `refactor-page-structure`, `add-milestones`, `add-auto-insights` (their sections join the table).
- Docs: `CLAUDE.md` (localStorage settings list, Dashboard sections table, form fields, Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
