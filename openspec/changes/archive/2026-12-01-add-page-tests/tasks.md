## 1. Helper

- [x] 1.1 Personal state for tests: seed localStorage through `renderWithTvData` (jsdom → the provider's localStorage fallback) — no `storage` prop needed (design updated)
- [x] 1.2 `renderWithTvData`: `personal` / `settings` options (seed localStorage), `routes` option, `location()` / `pushes()`; `src/pages/pageTest.fixture.ts` `stubBrowser()` (matchMedia, ResizeObserver, scrollTo)
- [ ] 1.3 Measure `npm test` wall time before the new files (baseline for the budget) — not done (no baseline recorded before the files were added)

## 2. Page tests

- [x] 2.1 `ShowDetailPage.test.tsx`: the three existing cases moved; Your take favorite / dropped update the stored entry, seeded rating shown next to TMDB, notes field enabled with the saved note once loaded; slug-id suggestions + numeric id → Browse all shows (from 2.5)
- [x] 2.2 `DashboardPage.test.tsx`: empty library (moved); Favorites section with / without favorites; a dropped show absent from Continue Watching
- [x] 2.3 `ShowsPage.test.tsx`: saved filters seed a bare URL once (replace, history length unchanged); URL beats saved filters; invalid sort / stale genre corrected; `page=999` clamped only once ready (not while loading); `?mine=favorites` and `?sort=myRating` with seeded personal entries
- [x] 2.4 `StatisticsPage.test.tsx`: `?tab=ratings` kept, `?tab=nope` → corrected; `?genre=Drama` scope narrows the summary; empty scope → Clear scope; personal rating chart empty vs filled
- [x] 2.5 `NotFoundPage.test.tsx`: `/stat` → "Did you mean Statistics?" link, following it lands on the target route (one push); unrelated URL → no suggestion (Show Detail's not-found cases live in `ShowDetailPage.test.tsx`)
- [x] 2.6 Remove `src/pages/pages.test.tsx` once its cases live in the per-page files

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test` (wall time vs the baseline; within ~15s or consolidated), `npm run build` — lint + build clean, 1106 tests pass (0.4.77 pass); wall time not compared: no baseline (1.3), and that run overlapped the e2e suite
- [x] 3.2 `CLAUDE.md` (Tests: page test files, helper options, `pageTest.fixture.ts`), `IDEAS.md` (remove the idea; Context section empty → remove it), `CHANGELOG.md`, version 0.4.76
