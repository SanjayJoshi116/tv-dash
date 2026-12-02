# CLAUDE.md — TV Dashboard

Lean rules only. Details, version notes, rationale, past bugs and the full test inventory are in **`Claude_History.md`**. Check it before changing a subsystem you don't know. Behavior contracts live in `openspec/specs/<capability>/spec.md`.

## Architecture

- Single-page React app with no backend. Data comes from the static `public/tv_series.csv`, fetched at runtime.
- **Base path:** the app must work at the domain root or under a sub-path (`--base=/tv-dash/`). Use `BASE_PATH` / `CSV_URL` from `src/constants/paths.ts`. **Never hardcode an absolute app URL** (`'/tv_series.csv'`, `'/index.html'`). Router paths are basename-relative, so they're fine.
- **Provider stack:** `RootErrorBoundary` → `AppThemeProvider` → `TvDataProvider` → `PersonalProvider` → `RouterProvider` → `AppLayout` [`RootRouteError`] → pathless `PagesOutlet` [`PageError`] → lazy page routes.
- **Data store:** `src/data/tvDataStore.ts` (`createTvDataStore()`; the page's store is `getAppTvDataStore()`, started in `main.tsx`). The fetch lifecycle (retries, timeout, 304 / validators, staleness) is in `utils/csvResource.ts` + `utils/csvFetch.ts`. Sources: saved IndexedDB copy, site, local file, demo (dev only).
- **Two selectors over one store:** `useTvData()` / `useShow(id)` are for pages; `useTvMeta()` (warnings, `loadedAt`, refreshing, source) is for the shell. `useTvData()` is a shallow-equal `useStoreSelector`; `useTvMeta()` selects the snapshot's `meta` object by identity (a new meta field goes in `META_FIELD`). The only context is `TvDataStoreContext`. Hooks live in `src/context/useTvDataContext.ts` and throw outside the provider. Never add a second published copy of store state.
- **`refetch`** = full reload (skeletons, data cleared on error). **`refresh()`** = background reload: touches nothing until it succeeds, and on failure keeps the data and resolves `false`.
- **Lookups:** use `getTvIndex(data)` / `findShow` (WeakMap per data array). Never mutate a data array.
- **Errors:** `TvDataError` is classified by stage, never by message text. All copy comes from `describeDataError`.
- **Staleness in the store:** one idiom, the epoch `AbortController`. Capture `epoch.signal` at the start of every async step and check `aborted` after each await. Source choices go through `chooseSource()`. Never add a new counter or identity check. Lifecycle too: `running()` = live epoch. `OpenFileResult` is switched on `status` exhaustively.

## CSV parsing (`src/utils/parseSeriesCsv.ts`, pure)

- Only a wrong field count skips a row (with a warning). Quote / delimiter errors are fatal. A row with an invalid or duplicate `TV ID` is skipped. If every row is skipped, that's fatal.
- `CSV_COLUMNS` is the one column table. Keep it in sync with `series-search.py`'s `FIELDNAMES`.
- **Unknown = `null`**, normalized only here. Consumers check `!= null` (never `> 0` or truthiness), render `'–'` or hide the element, and sort with `compareAscNullsLast` / `compareDescNullsLast` (never negate one to get the other).
- **Never reword a warning's `message`:** it is hashed for `dismissedWarnings`. Warnings say `record N`, never a line number.
- Parsing goes through `parseCsvAsync(string | Blob)` (a worker for ≥ 1M chars / bytes). One driver: `parseSeriesCsv` (Papa step mode). A local file is passed as its `File`, never read into a string on the main thread first.

## Styling

- **100% React inline styles.** No CSS files, Tailwind, CSS modules or styled-components. The one CSS rule is in `index.html`; the generated theme boot script is the only other exception.
- antd styling goes through `ConfigProvider` + tokens (`src/themes.ts`, `src/antdTheme.ts`).
- Padding: longhands only (`paddingTop` / `paddingInline` / `paddingBottom`).

## Theme system

- 7 built-in themes in `THEME_DEFS` (`src/themes.ts`), plus System and Custom. A new theme is data only and must pass the contract test (`themes.test.ts`).
- **Every theme-dependent color comes from the `Theme` object.** Never hardcode dark / light hexes. Access it with `useTheme()`. Tier colors come from `ratingTierColors` / `ratingColor` / `completionColor`.
- **`src/themes.ts` and `src/utils/settings.ts` must stay import-free**: the boot script (`themeBootScript.ts`, injected by the `tvdash-theme-boot` Vite plugin) imports them.
- Validate input with `isThemeName` / `parseThemePreference` / `parseCustomTheme`, never `THEMES[x] ?? fallback`.
- `?theme=` overrides the theme for the visit and is never saved.
- Color math lives in `src/utils/color.ts` only. Never append alpha digits to a color string; use `withAlpha`.

## Shared helpers (`src/constants/ui.ts`, `src/utils/derive.ts`)

- Ratings: `formatRating(v)` (never `toFixed`) and `<RatingBadge>`. Names: `showName(s)`. Progress: `progressOf(s)`. Statuses: the `STATUSES` table, `statusHex` / `statusTagColor`.
- Cards: `cardShadow` / `cardStyle`. Spacing: `SECTION_GAP` (24), `SPACING`, outer gutter `[16, 16]`, inner `[10, 10]`. Chart axis ticks use `fontSize: 11`.
- **Never index a plain object with a CSV string.** Use `lookup()` (own-key) and `Object.create(null)` count maps.
- Dates are `YYYY-MM-DD` and parse as UTC. Always format with `timeZone: 'UTC'`.

## Persistence

- All localStorage goes through `src/utils/settings.ts` (`getSettings` / `saveSetting`, key `SETTINGS_KEY`). Type-check every field you read. Never use `localStorage.clear()`.
- A new storage key must be added to `resetSettings()`. **Exception:** personal data (`tvdash-personal` + IndexedDB `tvdash-notes`) survives a reset.
- Cross-tab sync: `subscribeSettings`. Shows filters are intentionally not live.
- Delayed saves: `useDebouncedSave` / `useKeyedDebouncedSave` only. They flush on unmount **and** `pagehide`. Never hand-roll `setTimeout`.
- IndexedDB `tvdash` (v3) holds the saved CSV copy (text in `csv`, confirmation record in `csvMeta`) and the local file source, through `utils/idb.ts`. Plumbing never throws. A confirmation (304 / same text) writes only the record (`confirmCachedCsv`); never rewrite the text to move `savedAt`, and never treat a text as stored before `writeCachedCsv` resolved `true`. A local file is remembered only through `rememberLocalFile` (it owns the fallbacks). All IndexedDB goes through `runTx` (`op` gets the transaction).

## Components & data flow

- Pages read the contexts; components get data through props. The intentional exceptions (`useTheme()` in a few components, `usePersonal()` in `PersonalDataActions`, etc.) are listed in `Claude_History.md`. Don't add new ones casually.
- Data pages use `<DataGate state={useTvData()} fallback={<PageSkeleton/>}>{data => …}</DataGate>`. Memos that need `data` go in an inner content component.
- Shared state UIs: `LoadingState`, `ErrorState`, `useCopyToClipboard`. Never inline Spin / Alert patterns. Empty / not-found states use antd `Empty` inline.
- **Every element that opens a show is a `<ShowLink>`.** Clickable non-links use `activateOnKey` (`utils/a11y.ts`).
- **A new page = one `PAGES` row** (`src/routes/pages.ts`). Page titles come only from `pageTitleFor`.
- A new Dashboard section = a row in `pages/dashboard/sections.ts` + a renderer file. A new chart = an id + a `CHARTS` row + rows in `chartRows.ts`.
- A page layout change must update its skeleton (`src/components/skeletons/`).
- Breakpoints: `useBreakpoints()` / `useResponsiveColumns()` (shared store, right on the first render) for every layout. Only `AppLayout` / `FilterBar` keep antd's `Grid.useBreakpoint()`. Show Detail hero + its skeleton: `heroLayout()`.
- `React.memo` is on `ShowCard`, `ShowGrid`, `ShowTable`, `StatsBar`, `ChartsSection`.

## Security (CSV text is untrusted)

- Render CSV text only as React text or `<img src>`. Never use `dangerouslySetInnerHTML`, and never build an `href` from a CSV field.
- Allowed link targets: `showsLink({...})`, `/shows/${tvId}` (an integer), and the TMDB link `https://www.themoviedb.org/tv/${tvId}`. Nothing else is built from data.
- Downloads use `downloadBlob()`. Export text cells go through `safeCell`.

## Routing, URLs, shortcuts

- Shows view state lives in the URL (codec in `showFilters.ts`). Search typing replaces history entries; other changes push. Statistics scope + tab are URL only.
- `Content` (`#app-content`) scrolls, not the window: `useScrollRestoration`, no `ScrollRestoration`.
- Keys: `useHotkeys` only (never a raw `keydown` listener). The list is `SHORTCUTS` / `PAGE_SHORTCUTS`. A modal with focusable content calls `useSuspendShortcuts(open)`.
- Show-detail matching: `useMatch('/shows/:id')`. Path compares: `normalizePath`.

## Motion, a11y, lint

- Every animation reads `usePrefersReducedMotion()`: Recharts `isAnimationActive={!reducedMotion}`, and never wait for an animation event under reduced motion. `ResponsiveContainer` always gets `debounce={200}`.
- Every `Input` / `Select` / `Slider` / `Segmented` needs an `id` (and `name` where it applies).
- `react-hooks/set-state-in-effect`: don't use the render-time-adjustment pattern by reflex (it breaks under StrictMode). Suppress the rule with a comment instead.
- `react-hooks/refs`: never create ref-reading objects during render. Create them lazily behind a `useState` facade.

## CSV order

Last CSV rows = most recently watched. There is no timestamp. "Recent" = `.reverse()`.

## CSV generator (`series-search.py`)

A Tkinter + TMDB script that writes `public/tv_series.csv`. TMDB calls run in workers only (`run_bg` / `post`), never touching Tk. Key from `TMDB_API_KEY` (never hardcoded). Writes go to a temp file + `os.replace`. Test: `npm run test:gen` (local only).

## Tests

- Unit: Vitest. The default env is **node**; DOM tests need `// @vitest-environment jsdom`. There is no setup file. Fixtures: `parseSeriesCsv.fixture.ts` (`csv`, `row`, `withId`), `series.fixture.ts` (`makeSeries`), `tvData.fixture.tsx` (`renderWithTvData`), `pageTest.fixture.ts`, `csvFetch.fixture.ts` (`fakeResponse`, `deferred`, `stubFetch`), `parseWorker.fixture.ts` (`bigCsv`, `fakeParseWorker`). Never re-declare these fakes in a test.
- Data-layer tests drive `createTvDataStore()` directly (`src/data/tvDataStore*.test.ts`: `start()`, snapshot waits, `dispose()`). No React wrapper. Wait with `store.whenIdle()`, never a fixed sleep.
- A hand-rolled `matchMedia` stub calls `resetBreakpointStores()` (`stubMatchMedia` does). Test-only helpers are lint-fenced from app code (`eslint.config.js`); `whenIdle` is only on `TestableTvDataStore`.
- `App.test.tsx` is slow (20–40 s). Run it around root refactors, and don't add more full-`<App />` renders.
- E2E: Playwright. Import `test` / `expect` from `e2e/fixtures.ts` (it serves `TEST_CSV` and fails on console errors). Reuse its helpers; use `newTab()` for a second tab. Add cases to `TEST_CSV` instead of new CSV strings.
- Separate configs: `e2e:pwa` (build + preview), `e2e:subpath` (`--base=/sub/`).

## Lock file / versions

- After any `package.json` change, run **`npx -y npm@10 install`** (CI's npm). Check that `grep vitest/node_modules/esbuild package-lock.json` hits.
- Delete any stray root `vite.config.js` / `.d.ts`.
- **On a version bump:** `package.json` → `npx -y npm@10 install` → `CHANGELOG.md` → `features.txt` header → `BUG_BACKLOG.md` → the `IDEAS.md` "Last updated" line → README if user-facing.

## Project docs

`IDEAS.md` (open ideas only, each in one place), `BUG_BACKLOG.md`, `CHANGELOG.md`, `features.txt`, `openspec/` (propose / apply / archive; when a change ships, update the docs above), `Claude_History.md` (detailed reference).

**Keeping the two files apart:** `CLAUDE.md` gets a line only when a *rule* changes (a new must / never, a new one-place helper, a new table to add rows to). Everything else goes in the matching `Claude_History.md` section: how it works, version tags, rationale, test lists. When a proposal's tasks say "update `CLAUDE.md` (section X)", that means `Claude_History.md` section X, plus `CLAUDE.md` only if a rule changed. Keep `CLAUDE.md` under ~12 KB.

## Commands

```bash
npm run dev | build | test | lint | format
npm run e2e | e2e:pwa | e2e:subpath
npm run build:pages   # GitHub Pages at /tv-dash/
npm run test:gen      # series-search.py Tk check
```
