## 1. Model + storage

- [x] 1.1 `src/types/personal.ts`; `src/utils/personal.ts`: `parsePersonal` (canonical ids, field validation, truncation, empty entries dropped, `constructor` / `__proto__` keys), `mergePersonal` (newer `updatedAt` wins, counts), `exportPersonal` / `parsePersonalExport` + `personal.test.ts`
- [x] 1.2 `settings.ts`: `PERSONAL_KEY`, `readPersonalRaw` / `writePersonalRaw` / `removePersonal`, `subscribePersonal` (the per-show read-merge-write is in the provider); `resetSettings` leaves it (test asserts); `settings.test.ts`

## 2. Provider

- [x] 2.1 `PersonalProvider` + `usePersonal()` (throws outside), immediate saves, 500ms per-show notes debounce with unmount + `pagehide` flush, cross-tab apply with the pending-note guard; add to `App`
- [x] 2.2 Provider test (jsdom, fake timers): update applies + saves, note debounce + flush, other-tab write applied, pending note not overwritten, other show's write kept

## 3. Show Detail

- [x] 3.1 `PersonalCard` (`#personal`, `#personal-favorite`, `#personal-rating` + Clear, `#personal-dropped` with label, `#personal-notes`), "You 8 · TMDB 7.6" line; skeleton updated if the layout grows

## 4. Lists, filter, Dashboard

- [x] 4.1 `ShowCard` heart + Dropped pill, `ShowTable` name cell marks, `showAccessibleName(s, entry)` (+ `derive.test.ts`)
- [x] 4.2 `Filters.mine` (`MINE_OPTIONS`), `parseFilters`, codec `?mine=`, `extraFilterCount`, chip, `#shows-mine-filter`, `filterShows` personal argument, `parsePresets` keeps it (through `parseFilters`) + `showFilters.test.ts`
- [x] 4.3 Continue Watching / Not Started / picker exclude dropped (DashboardPage filters the list it hands them, keyed on the dropped ids — no util change) + e2e

## 5. Data panel

- [x] 5.1 `#personal-export` (JSON download), `#personal-import` (file → merge → "N added, M updated" / error), `#personal-delete` (`Popconfirm`)

## 6. Tests

- [x] 6.1 e2e `personal.spec.ts`: favorite + 4 stars on Show Detail → reload kept, card heart + link name, Mine → Favorites URL + list, drop a Continue Watching show → gone from the section (the picker gets the same list), notes typed + navigate away fast → kept, `?reset` keeps favorites, export → import into a cleared context restores, invalid import file → message, second tab sees the heart
- [x] 6.2 Heart color: `theme.star` (contract-tested ≥ 3:1 on `contentBg`); on a card it sits on the poster image with a drop shadow, so a fixed-background contrast test doesn't apply — dropped from `semantic-colors.spec.ts`

## 7. Verify & docs

- [x] 7.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 7.2 `CLAUDE.md` (localStorage: `tvdash-personal` + reset exception; data flow; form-field ids; Shows URL `mine`), `IDEAS.md` (remove the idea; Context section now empty → remove it), `CHANGELOG.md`, `features.txt`, README, version 0.4.71
