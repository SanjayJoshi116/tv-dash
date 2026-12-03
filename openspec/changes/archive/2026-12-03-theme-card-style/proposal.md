## Why

`cardShadow(isDark)` / `cardStyle(isDark)` branch on a boolean and hard-code two rgba shadows and a 10px radius — a theme-dependent value that isn't on `Theme`, against "every theme-dependent color comes from the `Theme` object". Dracula, Nord etc. can't have their own elevation. 7 of 13 changes for `IDEAS.md` → Constants; covers P2 "Theme-owned card style".

## What Changes

- `Theme` gains `card: { radius: number; shadow: string }`; every `THEME_DEFS` entry sets it (current dark / light values by default; Dracula gets a purple-tinted shadow, Nord a blue-grey one).
- `cardStyle(theme)` / `cardShadow(theme)` read it; ~20 call sites pass `theme` instead of `theme.isDark`.
- Custom theme inherits its base's `card`.
- Contract test: every theme has a valid `card` (radius > 0, non-empty shadow).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `theming`: adds "Card elevation follows the theme".

## Impact

- `src/themes.ts` (stays import-free), `src/themes.test.ts`, `src/constants/layout.ts`, `src/customTheme.ts`, every `cardStyle` / `cardShadow` caller (ChartCard, FilterBar, InsightsCard, OpenProgressChip, SkeletonFrame, StatsBar, StatsScopeBar, dashboard sections, DashboardPage, ShowDetailPage).
- Docs: `Claude_History.md` (§ Theme System), `IDEAS.md` (remove Constants P2 "Theme-owned card style"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.140 (`package.json` → `npx -y npm@10 install`)
