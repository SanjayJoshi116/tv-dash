# CLAUDE.md — TV Dashboard

Lean rules only. Details, rationale, past bugs, tests: **`docs/Claude_History.md`** (read it before an unfamiliar subsystem). Behavior contracts: `openspec/specs/<capability>/spec.md`.

## Architecture

- React SPA, no backend. Data: the static `public/tv_series.csv`, fetched at runtime.
- **Base path:** the app must work at the domain root or under a sub-path (`--base=/tv-dash/`). Use `BASE_PATH` / `CSV_URL` from `src/constants/paths.ts`. **Never hardcode an absolute app URL** (`'/tv_series.csv'`, `'/index.html'`).
- **Data store:** `src/data/tvDataStore.ts` (page store: `getAppTvDataStore()`).
- **Two selectors over one store:** `useTvData()` / `useShow(id)` are for pages; `useTvMeta()` is for the shell; a new meta field goes in `META_FIELD`. The only context is `TvDataStoreContext`. Never add a second published copy of store state.
- **`refetch`** = full reload (skeletons, data cleared on error). **`refresh()`** = background reload: touches nothing until it succeeds; a failure keeps the data and resolves `false`.
- **Lookups:** use `getTvIndex(data)` / `findShow` (WeakMap per data array). Data is `TvData` (read-only, `types/series.ts`); never cast it mutable. A `TvId` comes only from the parser or `parseTvId`.
- **Errors:** `TvDataError` is classified by stage, never by message text. All copy comes from `describeDataError`.
- **Staleness in the store:** one idiom, the epoch `AbortController`. Capture `epoch.signal` at the start of every async step and check `aborted` after each await. Source choices go through `chooseSource()`. Never add a new counter or identity check (lifecycle: `running()`). Switch `OpenFileResult` on `status` exhaustively.

## CSV parsing (`src/utils/parseSeriesCsv.ts`, pure)

- A row is skipped (with a warning) only for a wrong field count or an invalid / duplicate `TV ID`; every row skipped is fatal, and so are quote / delimiter errors. Inconsistent kept rows get a `notice` (`checkRow`, after all skips), never a change. Exception: a field normalized to `null` (bad date, unsafe poster) notices from the raw cell (`UNREADABLE`: one reason per column); blank / `N/A` is unknown, not a notice.
- `CSV_COLUMNS` is the one column table. A new column goes last and is optional (older files must load). Keep it in sync with the generator's `FIELDNAMES` (`tools/tvdash_gen/core.py`).
- **Unknown = `null`**, normalized only here. Consumers check `!= null` (never `> 0` or truthiness), render `'–'` or hide the element, and sort with `compareAscNullsLast` / `compareDescNullsLast` (never negate one to get the other).
- **Never reword a warning's `message`:** it is hashed for `dismissedWarnings`; values that change go in `detail` (not hashed). Warnings say `record N`, never a line number.
- Parsing goes through `parseCsvAsync(string | Blob)` (worker at ≥ `workerThreshold()`). One driver: `parseSeriesCsv`; its header pre-scan reads only `firstRecordText`. A local file is passed as its `File`, never read into a string on the main thread first.

## Styling

- **100% React inline styles:** no CSS files, Tailwind, CSS modules or styled-components (exceptions: the one rule in `index.html`, the theme boot script).
- antd styling goes through `ConfigProvider` + tokens (`src/themes.ts`, `src/antdTheme.ts`).
- Padding: longhands only (`paddingTop` / `paddingInline` / `paddingBottom`).

## Theme system

- Built-in themes: `THEME_DEFS` (`src/themes.ts`). A new theme is data only and must pass the contract test (`themes.test.ts`).
- **Every theme-dependent color comes from the `Theme` object.** Never hardcode dark / light hexes; read it with `useTheme()`. Tier colors come from the `constants/colors.ts` helpers (`ratingColor`, `sinceVisitColors`, …). Color distance / contrast floors: `colors.test.ts`.
- **`src/themes.ts` and `src/utils/settings.ts` may import only `src/types/theme.ts`** (boot script; lint-fenced). Theme types come from `types/theme`.
- Validate input with `isThemeName` / `parseThemePreference` / `parseCustomTheme`, never `THEMES[x] ?? fallback`.
- `?theme=` overrides the theme for the visit and is never saved.
- Color math lives in `src/utils/color.ts` only. Never append alpha digits to a color string; use `withAlpha`. A computed palette index: `paletteAt(colors, i)`.

## Shared helpers (`src/constants/{layout,colors,labels}.ts`, `src/utils/derive.ts`)

- Display formatting lives in `utils/format.ts` (pinned `en-US`; never a bare `toLocaleString`). Counts in labels: `countLabel(n, [one, many])`. Ratings: `formatRating(v)` (never `toFixed`) and `<RatingBadge>`. Names: `showName(s)`. Progress: `getTvIndex(data).view(s)`; without an index, only `utils/progress.ts`. Statuses: `STATUSES` + helpers; a status tag is `<StatusTag>`.
- Cards: `cardStyle(theme)` / `cardShadow(theme)` (`theme.card`). Spacing: `SECTION_GAP`, `SPACING`, Row gutters `GUTTER.outer` / `GUTTER.inner` (lint-fenced). Font sizes: `FONT` (lint-fenced on the scale); chart axis ticks use `FONT.caption`.
- **Never index a plain object with a CSV string.** CSV-keyed runtime maps are `Map`s; `lookup()` (own-key) + `Object.create(null)` only for static config and persisted records. Counts / weighted sums: `countBy` / `sumBy` / `summarize`. Distributions return `Bucket` rows; chart `dataKey`s use `BUCKET_KEYS`.
- Dates are `YYYY-MM-DD` and parse as UTC; display them with `formatDate`.
- Last CSV rows = most recently watched: "recent" = `recentFirst()` (row order, not Last Watched).

## Persistence

- All localStorage goes through `src/utils/settings.ts` (key `SETTINGS_KEY`). App code uses `readSetting` / `writeSetting` (`settingsSchema.ts`, lint-fenced); a new setting = a `SETTINGS_SCHEMA` row; renaming / reshaping one = a `MIGRATIONS` step (`settings.ts`). Never use `localStorage.clear()`.
- A new storage key must be added to `resetSettings()`. **Exception:** personal data (`tvdash-personal` + IndexedDB `tvdash-notes`) survives a reset.
- Cross-tab sync: `subscribeSetting(key, …)` (raw `subscribeSettings` is lint-fenced). Shows filters are intentionally not live.
- Delayed saves: `useDebouncedSave` / `useKeyedDebouncedSave` only. They flush on unmount **and** `pagehide`. Never hand-roll `setTimeout`.
- IndexedDB `tvdash`: `utils/idb.ts`, always via `runTx`; plumbing never throws. Unchanged text → `confirmCachedCsv` (record only); store a text only once `writeCachedCsv` resolved `true`; remember a local file only via `rememberLocalFile`.

## Components & data flow

- Pages read the contexts; components get data through props. Exceptions: `docs/Claude_History.md` (don't add more).
- Data pages use `<DataGate state={useTvData()} fallback={<PageSkeleton/>}>{data => …}</DataGate>`. Memos that need `data` go in an inner content component. Pages needing every row pass `whole`; on partial rows: no totals, export or URL sanitizing.
- Shared state UIs: `LoadingState`, `ErrorState`, `useCopyToClipboard` (own holder: `copyWithToast(api, …)`). Never inline Spin / Alert patterns. Empty / not-found states use antd `Empty` inline.
- **Every element that opens a show is a `<ShowLink>`.** Clickable non-links spread `activateOnKey(fn)` (`utils/a11y.ts`: `onKeyDown` + `onKeyUp`).
- **A new page = one `PAGES` row** (`src/routes/pages.ts`). Page titles come only from `pageTitleFor`.
- A new Dashboard section = a row in `pages/dashboard/sections.ts` + a renderer file; a list cap is its row's `limit` (`sectionLimit`). A new chart = an id + a `CHARTS` row + rows in `chartRows.ts`.
- A page layout change must update its skeleton (`src/components/skeletons/`).
- Breakpoints: `useBreakpoints()` / `useResponsiveColumns()` for every layout. Only `AppLayout` / `FilterBar` keep antd's `Grid.useBreakpoint()`. Show Detail hero + skeleton: `heroLayout()`.

## Security (CSV text is untrusted)

- Render CSV text only as React text or a poster `<img src>` (parser allow-list `isAllowedPosterUrl`: https `image.tmdb.org` only). Never use `dangerouslySetInnerHTML`.
- Links built from data: only `showsLink({...})`, `showPath(tvId)` (`routes/paths.ts`) and the TMDB link `https://www.themoviedb.org/tv/${tvId}`; never an `href` from a CSV field.
- Downloads use `downloadBlob()`. Export text cells go through `safeCell`.

## Routing, URLs, shortcuts

- Shows view state lives in the URL (codec in `showFilters.ts`). Search typing replaces history entries; other changes push. Statistics scope + tab are URL only.
- `Content` (`#app-content`) scrolls, not the window: `useScrollRestoration`, no `ScrollRestoration`.
- Keys: `useHotkeys` only (never a raw `keydown` listener). The list is `SHORTCUTS` / `PAGE_SHORTCUTS`. A modal with focusable content calls `useSuspendShortcuts(open)`. "Is it a text field": `isTypingTarget` only.
- Navigate with `useGo()` (targets typed `AppTo`; raw `useNavigate` and hand-built `/shows/…` are lint-fenced). Show-detail matching: `useMatch('/shows/:id')`. Path compares: `normalizePath`.

## Motion, a11y, lint

- Every animation reads `usePrefersReducedMotion()`: Recharts `isAnimationActive={!reducedMotion}`, CSS via `transition(MOTION.x, reducedMotion)`; never wait for an animation event under reduced motion. Durations / delays: `constants/motion.ts`. `ResponsiveContainer` gets `debounce={TIMING.chartResizeDebounce}`.
- Every `Input` / `Select` / `Slider` / `Segmented` needs an `id` (and `name` where it applies).
- `react-hooks/set-state-in-effect`: no render-time-adjustment pattern by reflex (breaks under StrictMode); suppress the rule with a comment.
- Indexed reads may be `undefined`: handle it; no `!` in app code (tests: `!` / `at()`).
- `react-hooks/refs`: ref-reading objects are created lazily behind a `useState` facade, never during render.

## CSV generator (`tools/tvdash_gen/`)

- `core.py` never imports Tk; window and CLI save only through `save_seasons` / `CsvStore`: backup first (a failed backup aborts the save), then temp file + `os.replace`; several writes as one undo step go in `CsvStore.batch()`. Rows match by `row_id`.
- Window TMDB calls run in workers only (`run_bg` / `post`).
- TMDB credential only via `read_credential` (environment): never hardcoded or printed; errors go through `redact`.
- `ruff check`, `ruff format --check`, `mypy` and `pytest` must pass (CI).

## Tests

- Vitest env is **node**; DOM tests need `// @vitest-environment jsdom`. Shared fakes live in `src/**/*.fixture.ts(x)`: never re-declare them.
- Type guarantees (must / must-not compile): `src/types/types.test.ts`.
- Never lower a coverage floor (`vitest.config.ts`) to make CI pass.
- Data-layer tests drive `createTvDataStore()` directly (no React wrapper) and wait with `store.whenIdle()`, never a fixed sleep.
- A hand-rolled `matchMedia` stub calls `resetBreakpointStores()`. Test-only helpers (`whenIdle`: `TestableTvDataStore` only) stay out of app code (lint-fenced).
- Add no more full-`<App />` renders (`App.test.tsx`: run it around root refactors).
- E2E: import `test` / `expect` from `e2e/fixtures.ts` and reuse its helpers (`newTab()` for a second tab, `stable*` for DOM reads). Add cases to `TEST_CSV`, never new CSV strings.

## Lock file / versions

- Node 24 (`.nvmrc`). After any `package.json` change: **`npx -y npm@11 install`**; `npm ci` must succeed, `npm ls vite` show one version.

## Project docs

`docs/IDEAS.md` (open ideas only, each in one place), `docs/BUG_BACKLOG.md` (one entry per cause), `CHANGELOG.md` (the only verification log), `docs/features.txt` (each feature once), `openspec/`, `docs/Claude_History.md`.

**Version bump / a change ships:** `package.json` → `npx -y npm@11 install` → `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated", README if user-facing. Tick post-push tasks (CI green, deploy live) only once checked.

**Keeping the two files apart:** `CLAUDE.md` gets only *rules* (must / never, one-place helper or table); how it works, versions, rationale, tests → `docs/Claude_History.md`, even if a task says "update `CLAUDE.md`". Keep it under 12 KB.

## Commands

```bash
npm run dev | dev:lan | preview:lan | build | build:pages | build:demo | analyze   # → reports/
npm run test | test:coverage | lint | format | format:check | e2e | e2e:pwa | e2e:subpath
npm run test:gen | bench   # local only
```
