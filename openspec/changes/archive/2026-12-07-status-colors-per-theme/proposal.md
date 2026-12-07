## Why

`STATUSES` keeps one fixed color per status for every theme, and no test checks those colors against a theme's background. Measured 2026-12-06 against the 3:1 minimum for non-text graphics: Returning Series green is 2.08:1 on Default Light and 2.10:1 on Solarized Light (38 of the real library's 161 shows), Pilot orange 2.18 / 2.21, Planned purple 2.05 on Dracula and 1.80 on Nord, Ended grey just passes (3.09). These colors are drawn on the page and card backgrounds by the status chart and its legend (Statistics), the Dashboard's Watch Status bars and the Not Started empty-state icon.

## What Changes

- Status colors drawn on theme surfaces come from the active theme: each status keeps its hue, with its lightness shifted only as far as needed to reach 3:1 against the page and card backgrounds (4.5:1 on High Contrast, matching its chart colors). A status color that already passes is unchanged
- Text drawn on a status color gets a readable color for the shifted color
- The status chart and legend, the Dashboard Watch Status bars and the Not Started empty-state icon use the theme's status colors; the Returning badge on poster cards keeps its fixed colors (it sits on the poster image, not on a theme surface)
- Contract tests: every built-in theme and both Custom bases; shifted statuses stay visibly apart from each other and from the tier / star colors
- Themes stay data only; no per-theme status table (unless a shifted color proves unrecognizable during apply)

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `status-display`: new requirement "Status colors are readable on every theme"
- `semantic-colors`: "Different meanings never share a color on one screen" — checked with each theme's own status colors, and the frequent statuses stay apart from each other (MODIFIED)

## Impact

- `src/constants/colors.ts`: pure `statusColor(status, surfaces, floor, fallback)` (and the readable text color on it); `src/hooks/useStatusColor.ts` binds it to the theme; `statusHex` replaced at its theme-surface callers
- `src/antdTheme.ts`: export the surface backgrounds helper it already computes (`contentBg` + rendered `colorBgContainer`) so status colors use the same two surfaces
- Callers: `ChartsSection.tsx`, `pages/dashboard/SidebarTabs.tsx`, `pages/dashboard/NotStartedList.tsx`
- Tests: `colors.test.ts` contract cases; e2e `semantic-colors.spec.ts` (one rendered check on Default Light)
