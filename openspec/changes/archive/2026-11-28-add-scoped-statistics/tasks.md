## 1. Pipeline

- [x] 1.1 `showFilters.ts`: `filterShows` (filter only, keeps order) used by `filterAndSortShows`; `Scope` type, `scopeFromParams`, `scopeToParams`, `isScopeActive`
- [x] 1.2 Tests: `filterShows` keeps input order; scope codec round trip; non-scope params ignored; inactive scope → no params
- [x] 1.3 `showsLink.ts`: merge base scope + target (target replaces same field, years intersect) (+ tests)

## 2. UI

- [x] 2.1 New `src/components/StatsScopeBar.tsx` (ids per spec; popover below `md`; options from the whole library)
- [x] 2.2 `StatisticsPage.tsx`: scope from URL (push on change, replace-correct invalid), memoized subset → `StatsBar` / `ChartsSection`, "Statistics for N of M shows" + Clear, empty-scope `Empty`, `onDrill` merges scope

## 3. Tests

- [x] 3.1 e2e (`statistics`): scope Crime → tile counts change + count line; Clear; `/stats` from nav after scoping → whole library; scoped URL + tab; scoped decade drill-down; empty scope → Clear scope; form-field ids; mobile popover at 375px

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (Statistics scope, `filterShows`, form fields, Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, README, version bump
