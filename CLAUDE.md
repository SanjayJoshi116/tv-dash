# CLAUDE.md — TV Dashboard

Lean rules only. Details, rationale, past bugs, tests: **`Claude_History.md`** (check it before touching an unfamiliar subsystem). Behavior contracts: `openspec/specs/<capability>/spec.md`.

## Architecture

- Single-page React app with no backend. Data comes from the static `public/tv_series.csv`, fetched at runtime.
- **Base path:** the app must work at the domain root or under a sub-path (`--base=/tv-dash/`). Use `BASE_PATH` / `CSV_URL` from `src/constants/paths.ts`. **Never hardcode an absolute app URL** (`'/tv_series.csv'`, `'/index.html'`).
- **Data store:** `src/data/tvDataStore.ts` (page store: `getAppTvDataStore()`).
- **Two selectors over one store:** `useTvData()` / `useShow(id)` are for pages; `useTvMeta()` (warnings, `loadedAt`, refreshing, source) is for the shell. A new meta field goes in `META_FIELD`. The only context is `TvDataStoreContext`. Hooks (`src/context/useTvDataContext.ts`) throw outside the provider. Never add a second published copy of store state.
- **`refetch`** = full reload (skeletons, data cleared on error). **`refresh()`** = background reload: touches nothing until it succeeds, and on failure keeps the data and resolves `false`.
- **Lookups:** use `getTvIndex(data)` / `findShow` (WeakMap per data array). Data is `TvData` (read-only rows + array, `types/series.ts`); never cast it mutable. A `TvId` comes only from the parser or `parseTvId`.
- **Errors:** `TvDataError` is classified by stage, never by message text. All copy comes from `describeDataError`.
- **Staleness in the store:** one idiom, the epoch `AbortController`. Capture `epoch.signal` at the start of every async step and check `aborted` after each await. Source choices go through `chooseSource()`. Never add a new counter or identity check. Lifecycle too: `running()` = live epoch. `OpenFileResult` is switched on `status` exhaustively.

## CSV parsing (`src/utils/parseSeriesCsv.ts`, pure)

- Only a wrong field count skips a row (with a warning). Inconsistent kept rows get a `notice` (`checkRow`, after all skips), never a change. Exception: a field normalized to `null` (bad date, unsafe poster) notices from the raw cell (`UNREADABLE`: one reason per column). Quote / delimiter errors are fatal. A row with an invalid or duplicate `TV ID` is skipped. If every row is skipped, that's fatal.
- `CSV_COLUMNS` is the one column table. A new column goes last and is optional (older files must load). Keep it in sync with the generator's `FIELDNAMES` (`tvdash_gen/core.py`).
- **Unknown = `null`**, normalized only here. Consumers check `!= null` (never `> 0` or truthiness), render `'–'` or hide the element, and sort with `compareAscNullsLast` / `compareDescNullsLast` (never negate one to get the other).
- **Never reword a warning's `message`:** it is hashed for `dismissedWarnings`; values that change go in `detail` (not hashed). Warnings say `record N`, never a line number.
- Parsing goes through `parseCsvAsync(string | Blob)` (worker at ≥ `workerThreshold()`). One driver: `parseSeriesCsv`; its header pre-scan reads only `firstRecordText`. A local file is passed as its `File`, never read into a string on the main thread first.

## Styling

- **100% React inline styles.** No CSS files, Tailwind, CSS modules or styled-components. The one CSS rule is in `index.html`; the generated theme boot script is the only other exception.
- antd styling goes through `ConfigProvider` + tokens (`src/themes.ts`, `src/antdTheme.ts`).
- Padding: longhands only (`paddingTop` / `paddingInline` / `paddingBottom`).

## Theme system

- Built-in themes: `THEME_DEFS` (`src/themes.ts`). A new theme is data only and must pass the contract test (`themes.test.ts`).
- **Every theme-dependent color comes from the `Theme` object.** Never hardcode dark / light hexes. Access it with `useTheme()`. Tier colors come from `ratingTierColors` / `ratingColor` / `completionColor`. Color distance / contrast floors: `colors.test.ts`.
- **`src/themes.ts` and `src/utils/settings.ts` may import only `src/types/theme.ts`** (boot script; lint-fenced). Theme types come from `types/theme`.
- Validate input with `isThemeName` / `parseThemePreference` / `parseCustomTheme`, never `THEMES[x] ?? fallback`.
- `?theme=` overrides the theme for the visit and is never saved.
- Color math lives in `src/utils/color.ts` only. Never append alpha digits to a color string; use `withAlpha`. A computed palette index: `paletteAt(colors, i)`.

## Shared helpers (`src/constants/{layout,colors,labels}.ts`, `src/utils/derive.ts`)

- Display formatting lives in `utils/format.ts` (pinned `en-US`; never a bare `toLocaleString`). Counts in labels: `countLabel(n, [one, many])`. Ratings: `formatRating(v)` (never `toFixed`) and `<RatingBadge>`. Names: `showName(s)`. Progress: `getTvIndex(data).view(s)`; without an index, `utils/progress.ts` (the only import path). Statuses: the `STATUSES` table + its helpers; a status tag is `<StatusTag>`.
- Cards: `cardStyle(theme)` / `cardShadow(theme)` (`theme.card`). Spacing: `SECTION_GAP` (24), `SPACING` (`SPACING.inner` = 10), Row gutters `GUTTER.outer` / `GUTTER.inner` (lint-fenced). Font sizes: `FONT` (lint-fenced on the scale); chart axis ticks use `FONT.caption`.
- **Never index a plain object with a CSV string.** CSV-keyed runtime maps are `Map`s; `lookup()` (own-key) + `Object.create(null)` only for static config and persisted records. Counts / weighted sums: `countBy` / `sumBy` / `summarize`. Distributions return `Bucket` rows; chart `dataKey`s use `BUCKET_KEYS`.
- Dates are `YYYY-MM-DD` and parse as UTC; display them with `formatDate`.

## Persistence

- All localStorage goes through `src/utils/settings.ts` (key `SETTINGS_KEY`). App code reads / writes settings with `readSetting` / `writeSetting` (`settingsSchema.ts`, lint-fenced); a new setting = a `SETTINGS_SCHEMA` row; renaming / reshaping one = a `MIGRATIONS` step (`settings.ts`). Never use `localStorage.clear()`.
- A new storage key must be added to `resetSettings()`. **Exception:** personal data (`tvdash-personal` + IndexedDB `tvdash-notes`) survives a reset.
- Cross-tab sync: `subscribeSetting(key, …)` (raw `subscribeSettings` is lint-fenced). Shows filters are intentionally not live.
- Delayed saves: `useDebouncedSave` / `useKeyedDebouncedSave` only. They flush on unmount **and** `pagehide`. Never hand-roll `setTimeout`.
- IndexedDB `tvdash` (CSV copy + local file): `utils/idb.ts`, always via `runTx`; plumbing never throws. A 304 / same text writes only the record (`confirmCachedCsv`), never the text; a text isn't stored until `writeCachedCsv` resolved `true`. A local file is remembered only via `rememberLocalFile`.

## Components & data flow

- Pages read the contexts; components get data through props. Exceptions are listed in `Claude_History.md`; don't add more casually.
- Data pages use `<DataGate state={useTvData()} fallback={<PageSkeleton/>}>{data => …}</DataGate>`. Memos that need `data` go in an inner content component.
- Shared state UIs: `LoadingState`, `ErrorState`, `useCopyToClipboard`. Never inline Spin / Alert patterns. Empty / not-found states use antd `Empty` inline.
- **Every element that opens a show is a `<ShowLink>`.** Clickable non-links spread `activateOnKey(fn)` (`utils/a11y.ts`: `onKeyDown` + `onKeyUp`).
- **A new page = one `PAGES` row** (`src/routes/pages.ts`). Page titles come only from `pageTitleFor`.
- A new Dashboard section = a row in `pages/dashboard/sections.ts` + a renderer file; a list cap is its row's `limit` (`sectionLimit`). A new chart = an id + a `CHARTS` row + rows in `chartRows.ts`.
- A page layout change must update its skeleton (`src/components/skeletons/`).
- Breakpoints: `useBreakpoints()` / `useResponsiveColumns()` for every layout. Only `AppLayout` / `FilterBar` keep antd's `Grid.useBreakpoint()`. Show Detail hero + its skeleton: `heroLayout()`.

## Security (CSV text is untrusted)

- Render CSV text only as React text or a poster `<img src>` (parser allow-list `isAllowedPosterUrl`: https `image.tmdb.org` only). Never use `dangerouslySetInnerHTML`, and never build an `href` from a CSV field.
- Allowed link targets: `showsLink({...})`, `showPath(tvId)` (`routes/paths.ts`), and the TMDB link `https://www.themoviedb.org/tv/${tvId}`. Nothing else is built from data.
- Downloads use `downloadBlob()`. Export text cells go through `safeCell`.

## Routing, URLs, shortcuts

- Shows view state lives in the URL (codec in `showFilters.ts`). Search typing replaces history entries; other changes push. Statistics scope + tab are URL only.
- `Content` (`#app-content`) scrolls, not the window: `useScrollRestoration`, no `ScrollRestoration`.
- Keys: `useHotkeys` only (never a raw `keydown` listener). The list is `SHORTCUTS` / `PAGE_SHORTCUTS`. A modal with focusable content calls `useSuspendShortcuts(open)`.
- Navigate with `useGo()` (targets typed `AppTo`; raw `useNavigate` and hand-built `/shows/…` are lint-fenced). Show-detail matching: `useMatch('/shows/:id')`. Path compares: `normalizePath`.

## Motion, a11y, lint

- Every animation reads `usePrefersReducedMotion()`: Recharts `isAnimationActive={!reducedMotion}`, CSS via `transition(MOTION.x, reducedMotion)`; never wait for an animation event under reduced motion. Durations / delays: `constants/motion.ts` (`TIMING` ignores reduced motion). `ResponsiveContainer` gets `debounce={TIMING.chartResizeDebounce}`.
- Every `Input` / `Select` / `Slider` / `Segmented` needs an `id` (and `name` where it applies).
- `react-hooks/set-state-in-effect`: don't use the render-time-adjustment pattern by reflex (it breaks under StrictMode). Suppress the rule with a comment instead.
- Indexed reads may be `undefined`: handle it; no `!` in app code (tests: `!` / `at()`).
- `react-hooks/refs`: never create ref-reading objects during render. Create them lazily behind a `useState` facade.

## CSV order

Last CSV rows = most recently watched (no timestamp): "recent" = `recentFirst()`.

## CSV generator (`series-search.py` → `tvdash_gen/`)

Writes `public/tv_series.csv`. `series-search.py` only dispatches. `core.py` never imports Tk; window and CLI save through `save_seasons` / `CsvStore`. Window TMDB calls run in workers only (`run_bg` / `post`). Credential via `read_credential` only (env; never hardcoded or printed; errors through `redact`). Writes: backup to `public/backups/` (`CsvStore.backup`; a failed backup aborts the save), then temp file + `os.replace`. Backups / temp / `.bak` never reach `dist` (`dropCsvBackups`). Rows match by `row_id` (trimmed). Deps: `requirements*.txt` (dev tools pinned exactly); config: `pyproject.toml`; `ruff check`, `ruff format --check`, `mypy`, `pytest` must pass (CI).

## Tests

- Unit: Vitest. The default env is **node**; DOM tests need `// @vitest-environment jsdom`. There is no setup file. Shared fakes live in `src/**/*.fixture.ts(x)`. Never re-declare them in a test.
- Type guarantees (must / must-not compile): `src/types/types.test.ts`.
- Coverage floors (`vitest.config.ts` `coverage.thresholds`, `src/utils` / `src/hooks`) are a floor: never lower one to make CI pass.
- Data-layer tests drive `createTvDataStore()` directly (`tvDataStore*.test.ts`). No React wrapper. Wait with `store.whenIdle()`, never a fixed sleep.
- A hand-rolled `matchMedia` stub calls `resetBreakpointStores()` (`stubMatchMedia` does). Test-only helpers are lint-fenced from app code (`eslint.config.js`); `whenIdle` is only on `TestableTvDataStore`.
- `App.test.tsx` is slow: run it around root refactors; add no more full-`<App />` renders.
- E2E: Playwright, linted + type-checked in `npm run lint`; DOM reads via the `stable*` helpers. Import `test` / `expect` from `e2e/fixtures.ts` (it serves `TEST_CSV` and fails on console errors). Reuse its helpers; use `newTab()` for a second tab. Add cases to `TEST_CSV` instead of new CSV strings.

## Lock file / versions

- Node 24 (`.nvmrc`). After any `package.json` change: **`npx -y npm@11 install`** (CI's npm); `npm ci` must succeed, `npm ls vite` show one version.
- **Version bump:** `package.json` → `npx -y npm@11 install` → `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md`, `IDEAS.md` "Last updated", README if user-facing.

## Project docs

`IDEAS.md` (open ideas only, each in one place), `BUG_BACKLOG.md`, `CHANGELOG.md`, `features.txt`, `openspec/` (when a change ships, update the docs above), `Claude_History.md` (reference).

**Keeping the two files apart:** `CLAUDE.md` gets only *rules* (must / never, one-place helper or table); how it works, versions, rationale, tests → `Claude_History.md`, even when a task says "update `CLAUDE.md`". Keep it under ~12 KB.

## Commands

```bash
npm run dev | dev:lan | preview:lan | build | test | test:coverage | lint | format | format:check
npm run analyze       # → reports/ (never the repo root: /stats)
npm run e2e | e2e:pwa | e2e:subpath
npm run build:pages   # Pages, /tv-dash/
npm run test:gen      # generator Tk check
npm run bench         # not in CI
```
