## Context

`renderWithTvData(ui, spec, { path, route, meta, refetch })` (`src/context/tvData.fixture.tsx`) renders `AppThemeProvider` → `TvDataTestProvider` (data + meta values) → `PersonalProvider` (real one, reading real localStorage) → `createMemoryRouter` with one route plus a `*` catch-all. jsdom page tests still stub `matchMedia` (`stubMatchMedia`) and `ResizeObserver`, and `Element#scrollTo`. Pages read `useTvData()` and `usePersonal()`; Shows / Statistics derive state from `useSearchParams` and correct the URL with `replace` in effects. By the time this change runs, `PersonalProvider` also loads notes asynchronously from IndexedDB (`move-notes-to-indexeddb`) and the Dashboard has a Favorites section (`add-favorites-dashboard`).

## Goals / Non-Goals

**Goals:** page decisions testable without a browser; the helper stays one call; suite time stays reasonable (target: page tests add < 15s to a full parallel run).

**Non-Goals:** replacing e2e specs; snapshot tests; testing antd internals (dropdown animations, portals beyond what `findBy` needs).

## Decisions

- **Personal state in tests** — `renderWithTvData`'s `personal` (and `settings`) options write the raw value to jsdom's localStorage before rendering; jsdom has no IndexedDB, so `PersonalProvider` runs its documented localStorage fallback and the real code path is exercised. `stubBrowser()` clears localStorage in `beforeEach`, so tests in a file don't leak.
  - Alternative considered first: an injectable `storage` prop on `PersonalProvider` — dropped during implementation: it would add a production-code seam only tests use, while seeding localStorage needs none.
- **Router access** — `renderWithTvData` returns `{ router }` already; add `location()` (= `router.state.location`) and `pushes()` (PUSH navigations recorded by a `router.subscribe` in the helper) for the seed-once / replace assertions. `routes?: RouteObject[]` option for tests that follow a link to another page (e.g. not-found suggestion → Shows); default stays one route + catch-all.
- **Files** — split by page: `ShowsPage.test.tsx`, `StatisticsPage.test.tsx`, `NotFoundPage.test.tsx`, `DashboardPage.test.tsx`, `ShowDetailPage.test.tsx` (the four existing cases move in); Vitest runs files in parallel, so splitting keeps wall time down. Each file: `// @vitest-environment jsdom`, shared `beforeEach` stubs via a small `stubBrowser()` in `src/hooks/matchMedia.fixture.ts`'s neighbor `src/pages/pageTest.fixture.ts`.
- **Assertions on URL corrections** — wait with `waitFor(() => expect(location().search).toBe(…))`; history length unchanged for `replace` corrections.
- **Timing budget** — measure the full `npm test` before / after; if page files add more than ~15s, merge the slowest into fewer renders per file (state reset via `router.navigate` instead of a fresh render).

## Risks / Trade-offs

- [Brittle tests tied to antd markup] → query by role / label / ids the app already guarantees (CLAUDE.md form-field ids), never by antd class names except where e2e already does.
- [Duplication with e2e] → accepted on purpose; each page test file names the e2e spec covering the browser side so a future cleanup can trim either.
