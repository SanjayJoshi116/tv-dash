## 1. Helper

- [x] 1.1 `antdTheme.ts`: export `surfaceBackgrounds(theme)` from the existing cached derivation
- [x] 1.2 `constants/colors.ts`: pure `statusColor(status, surfaces, floor, fallback)`, `statusFloor(theme)` (3; High Contrast 4.5), `statusOnColor`; `src/hooks/useStatusColor.ts` binds them to the current theme
- [x] 1.3 Measure all built-in themes + both Custom bases (a test table): which statuses shift, by how much; review shifted colors by eye (Default Light, Solarized Light, Dracula, Nord)

## 2. Callers

- [x] 2.1 `ChartsSection.tsx` status chart + legend, `pages/dashboard/SidebarTabs.tsx` Watch Status bars, `pages/dashboard/NotStartedList.tsx` icon → `useStatusColor()`
- [x] 2.2 `ShowCard.tsx` poster badge unchanged (comment why)

## 3. Tests

- [x] 3.1 `colors.test.ts`: per theme (built-in + Custom dark / light) each known status ≥ floor on both surfaces; unchanged when already passing; hue kept; `statusOnColor` ≥ 4.5; ΔE vs tier fills / star with shifted colors; ΔE between shifted Returning / Ended / Canceled
- [x] 3.2 e2e `semantic-colors.spec.ts`: on Default Light, the Statistics status chart's Returning Series fill has ≥ 3:1 vs the card background

## 4. Docs & ship

- [x] 4.1 Verify (targeted): `colors.test.ts`, `themes.test.ts`, `customTheme.test.ts`, chart / dashboard tests touching the callers, e2e `semantic-colors.spec` + `statistics.spec`; lint, `tsc -b`, format check
- [x] 4.2 `CLAUDE.md` Theme system: status colors on theme surfaces come from `statusColor` (one line, under 12 KB); `docs/Claude_History.md` (measurements, why both surfaces), `CHANGELOG.md`, `docs/features.txt`, `docs/IDEAS.md` (remove Theme system P1; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
