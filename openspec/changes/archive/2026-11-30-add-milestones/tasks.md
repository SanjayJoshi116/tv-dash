## 1. Logic

- [x] 1.1 `src/utils/milestones.ts`: `MILESTONE_TRACKS`, `milestoneProgress(data)`
- [x] 1.2 Tests: below first threshold; exactly at threshold; between; above last; hours floor (999.9 h → not 1,000); explored genre needs ≥ 5 shows all completed; inherited-key genre names safe

## 2. UI

- [x] 2.1 `src/pages/dashboard/Milestones.tsx`: tiles per spec, theme colors, `Progress` with `aria-label`, wraps on mobile
- [x] 2.2 `DashboardPage`: memoized `milestoneProgress(data)`, section under the stat cards

## 3. Tests

- [x] 3.1 e2e (`dashboard`): expected badge + next text for `TEST_CSV`; no horizontal overflow at 375px

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, README, version bump
