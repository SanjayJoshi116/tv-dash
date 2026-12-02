## 1. Favorites section

- [x] 1.1 `DASHBOARD_SECTIONS` row `favorites` (main, after `recent`); `dashboardLayout.test.ts`: an old saved layout (without it, Recently Watched hidden) → favorites inserted after recent, other choices kept
- [x] 1.2 `showsLink` `mine` input + `showsLink.test.ts` case
- [x] 1.3 `FavoritesSection` (compact rows like Not Started: poster, progress, own rating, View all → `showsLink({ mine: 'favorites' })`); `DashboardPage` memo on favorite ids + renderer (`null` without favorites)

## 2. Picker

- [x] 2.1 `picker.ts`: `FAVORITE_WEIGHT`, `pickerWeight(s, mean, favorite)`, `favoritesOnly` + injected `isFavorite` in `pickerCandidates`; tests (weight doubles, cumulative draw with a stub RNG, favorites-only pool, no predicate → unchanged)
- [x] 2.2 `WatchPicker`: `#picker-favorites` toggle (only when the mode's pool has a favorite, `aria-pressed`), heart on a favorite suggestion, accessible name; `DashboardPage` passes `isFavorite`

## 3. Tests

- [x] 3.1 e2e: two favorites → section with both, most recent first, View all → `?mine=favorites`; no favorites → no section (hide / move come from the shared Customize panel, covered by `dashboard.spec.ts` for every section)
- [x] 3.2 e2e: picker Favorites only → the one in-progress favorite, Pick again disabled; toggle absent without favorites

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-01 in the 0.4.77 verification pass (lint + build clean, 1106 unit, 314 e2e, 5 PWA, 9 sub-path)
- [x] 4.2 `CLAUDE.md` (Dashboard sections, picker options, `showsLink` inputs), `IDEAS.md` (remove the idea), `CHANGELOG.md`, `features.txt`, README, version 0.4.73
