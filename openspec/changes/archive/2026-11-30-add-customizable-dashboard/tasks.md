## 1. Model

- [x] 1.1 `src/pages/dashboard/sections.ts`: `DASHBOARD_SECTIONS`, `SectionId`, `DEFAULT_LAYOUT`
- [x] 1.2 `src/utils/dashboardLayout.ts`: `parseDashboardLayout`, `moveSection`, `setVisible`
- [x] 1.3 Tests: non-array / null / object → default; unknown ids dropped; duplicates; non-boolean visible; missing ids appended at default index; inherited-key ids (`constructor`); moves within column, skipping other column, ends no-op

## 2. UI

- [x] 2.1 `DashboardPage.tsx`: layout state from `parseDashboardLayout(getSettings().dashboardLayout)`, render per column from the table, save on change, all-hidden `Empty` + Customize
- [x] 2.2 `src/pages/dashboard/CustomizeDrawer.tsx`: switches + move buttons (ids, `aria-label`s), Reset to default, column groups

## 3. Tests

- [x] 3.1 e2e (`dashboard`): hide → gone, persisted across reload; move Not Started up → DOM order; keyboard only (Tab / Space / Enter); Reset; all hidden → Empty + Customize opens drawer; corrupt saved value (`seedSettings`) → default; `?reset` → default

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (localStorage: `dashboardLayout` field; Dashboard sections table; form fields; Tests), `IDEAS.md` (→ Completed; Constants "Named Dashboard limits" can hang off the table), `CHANGELOG.md`, `features.txt`, README, version bump
