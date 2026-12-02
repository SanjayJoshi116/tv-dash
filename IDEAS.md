# IDEAS

Open improvement ideas per module. Bugs live in [BUG_BACKLOG.md](BUG_BACKLOG.md). Shipped work is in [CHANGELOG.md](CHANGELOG.md) and `openspec/changes/archive/`; shipped ideas are removed from this file.

_Last updated 2026-12-02 (v0.4.78 — code-review fixes of 0.4.77 (no idea shipped or added); v0.4.77 — verification pass of 0.4.72–0.4.76 + the five follow-up changes archived: unit-test time baseline left as a follow-up, e2e list-read helper and flake visibility added under Outside `src/`; v0.4.76 — per-page jsdom tests; every Context follow-up shipped, section removed; v0.4.75 — opened local files followed (Chromium); v0.4.74 — notes moved to IndexedDB (marks stay sync); v0.4.73 — Favorites Dashboard section + picker; v0.4.72 — My rating sort / column, rating vs TMDB charts, export with notes; v0.4.71 — refreshed after the six Context changes (0.4.66–0.4.71: typed data state, data / meta contexts + shared index, refresh on tab return + 304s, instant start from the saved copy, your own CSV + worker parsing, personal notes): Context ideas all shipped, follow-ups from that work added under Context; stale references updated across modules)._ Test coverage: 1125 unit, 314 + 5 PWA + 9 sub-path e2e, 37 generator checks.

## Open follow-ups

- [ ] Sidebar collapse persists across desktop ↔ mobile resize — not covered by the Playwright check (from the Components browser check).
- [ ] Unit-test wall-time budget (left from `add-page-tests` task 1.3) — no baseline was recorded before the per-page test files landed; the 0.4.77 `npm test` took ~200s but overlapped the e2e run. Time a clean `npm test` once, record it here / in CLAUDE.md, and consolidate page tests if they cost more than ~15s.

## Improvement Ideas

New-feature / out-of-the-box ideas per module (not bugs). P1 = high value, low cost · P2 = worth doing · P3 = nice-to-have / experimental. Each idea is listed once, in the module that owns it; related ideas elsewhere point to it.

### Hooks (`src/hooks/`)
Scope: `useTvDataSource.ts` (data loading: saved copy / site CSV / local file / demo, refresh, `openFile`) and `useRefreshOnVisible.ts` (+ tests), plus the small shared hooks `useHotkeys`, `useMediaQuery`, `usePrefersReducedMotion`, `useOnlineStatus`, `useDocumentTitle`, `useCountUp`, `useGridWindow`, `usePosterColor` (most with a test). Also: hook-shaped logic currently inlined in pages/components that could live here.

#### P1
- **Detect "CSV missing → got index.html"** — SPA hosts (Netlify / Vercel / GitHub Pages rewrites, and possibly Vite dev's HTML fallback — verify) answer a missing CSV (`CSV_URL` — `/tv_series.csv` at the root, under the base otherwise) with `200` + `index.html`. The parser then reports "The data file couldn't be read" (missing columns) instead of "Data file not found". Check `Content-Type` (or a leading `<!doctype` / `<html`) before parsing and classify it like a 404 (`TvDataError` http 404), so the error screen also offers "Open a CSV file…" (v0.4.70).
- **Always revalidate the CSV** — background refreshes bypass the HTTP cache with their own validators (v0.4.68), and a start from the saved copy revalidates that way too (v0.4.69); only a first visit (no saved copy) and Retry still use the default HTTP cache (the service worker's NetworkFirst sits in front of it in production builds). On a static host with heuristic caching, a stale copy can come back there. `cache: 'no-cache'` (conditional request → cheap 304 when unchanged).
- **Extract the inlined hooks** — hook-shaped logic lives in pages/components with no unit tests:
  - `useDebouncedSetting(key, value, ms)` — ShowsPage's debounce + flush-on-unmount (the subtle part CLAUDE.md warns about); also the Custom theme save in `ThemeContext` and the per-show notes save in `PersonalProvider` (500ms, flushed on unmount + `pagehide`).
  - `useScrollDirection(ref, { threshold, ignoreMs })` — `BottomNav`'s scroll logic incl. the 800ms scroll-anchoring guard.
  - `useClampOverflow(ref, deps)` — Show Detail's `ResizeObserver` "Show more" check.
  - `useSidebarCollapsed()` — `AppLayout`'s `tvdash-sidebar` read/write (keeps the intentional separate key).
  - `useResponsiveColumns(tiers)` — `responsiveColumns` sits in `constants/ui.ts` but is logic over `Grid.useBreakpoint()`; the tier tables (`ShowGrid`, `StatsBar`) stay in constants as named values (`SHOW_GRID_COLUMNS`, `STATS_COLUMNS`).
  Each gets a focused jsdom test; components shrink to rendering.

#### P2
- **Retry with backoff for transient failures** — network errors / 5xx get 2 automatic retries (e.g. 1s, 3s) before showing `ErrorState`; 404 / parse errors fail immediately. Abort/stale logic already supports it (new controller per attempt).
- **Load timing** — record fetch + parse durations (`performance.measure`) and expose `loadMs` in dev / a tooltip; also mark app mount → first chart paint, and how much the saved-copy start (v0.4.69) and the worker (v0.4.70) actually save.
- **Tests for the new behaviors** — HTML-instead-of-CSV, `no-cache` passed, retry/backoff with fake timers, extracted hooks above.

#### P3
- **Generic `useCsvResource(url, parse)`** — separate the fetch lifecycle (abort, stale, timeout, retry) from the TV-specific parser; `useTvDataSource` keeps only the source switching (saved copy / local / demo). Pays off if a second fetched data file appears (e.g. a watch log).
- **`AbortSignal.timeout` + `AbortSignal.any`** — replaces the manual `setTimeout` + `timedOut` flag (`err.name === 'TimeoutError'` distinguishes it). Needs Chrome 116 / Safari 17.4+; check the support target first.
- **`useSyncExternalStore` data store** — move fetch state into a tiny module-level store (subscribe/getSnapshot); StrictMode double-effects stop mattering, and the selector hooks (`useShow(id)`, v0.4.67 — today they re-render on every data-context change) re-render only on their slice.
- **Streaming parse with progress** — big files already parse in a worker (v0.4.70) but in one go; Papa's chunked parse inside the worker could post progress (bytes parsed / file size) for a progress bar while opening a large local file.

### Utils (`src/utils/`)
Scope: `derive.ts`, `parseSeriesCsv.ts`, `showFilters.ts`, `settings.ts`, `fuzzy.ts`, `suggestions.ts`, `color.ts`, `exportData.ts` and the other small helpers + their tests.

#### P1
- **`Intl.DisplayNames` for languages** — `LANGUAGE_NAMES` hard-codes 10 ISO codes; anything else shows as `TR` / `DA` / `SV`. `new Intl.DisplayNames(['en'], { type: 'language' }).of(code)` names every code (fallback to uppercase on a `RangeError` for junk). Only `languageName(code)` (`derive.ts`, v0.4.41 — Statistics chart, Shows language filter / chips) needs to change; Show Detail's meta row should switch to it too.
- **Soft data-quality warnings** — parser only warns when it *skips* a row (structured `CsvWarning`s with a `reason` since v0.4.66). Keep the row but warn on contradictions: `episodesWatched > totalEpisodes` (Show Detail renders "110%"), `seasonsWatched` containing a season > `seasons`, negative counts / popularity, unparseable `First Air Date`. Add a `level` (or new non-skip reasons) to `CsvWarning` so the banner's reason summary can say "3 rows look inconsistent" without implying data loss.
- **Accent-insensitive Shows search** — the quick switcher / search suggestions / 404 matching already use `normalizeText` (`fuzzy.ts`), but the search text (`getTvIndex(data).search`, `utils/tvIndex.ts`) and the `q` filter only `toLowerCase()`: "pokemon" is suggested but filters to nothing. Run index + query through `normalizeText`.
- **Typed settings schema** — `settings.ts` returns `Record<string, unknown>` and each caller re-implements validation (`parseFilters`, `parseThemePreference`, `parseShowsView`, `parseDashboardLayout`, `parsePresets`, `parsePersonal`, …). A small schema `{ filters: isFilters, themeName: isThemeName, … }` + `getSetting(key)` returning the validated type or the default puts all checks in one tested place — and a new persisted setting just adds a key.
- **`countBy` helper in `derive.ts`** — genre / status / network / actor / creator / language / age-rating distributions are seven copies of "null-proto count map → entries → sort desc → slice". `countBy(data, s => keys, { n, label })` returns `NameValue[]`; also gives one place for a deterministic tie-break (count desc, then name) so chart order doesn't shift when CSV row order changes.

#### P2
- **`format.ts` split + `Intl.NumberFormat`** — formatters (`formatRating`, `formatRuntime`, `truncate`, `relativeTime`, the inline `toLocaleString()` calls, Show Detail's `formatDate`) move out of `derive.ts` into `format.ts` (previously skipped — now there are enough of them). Add compact numbers (`12.3k`), `formatDuration` with days for big totals ("12d 4h"), and `Intl.RelativeTimeFormat` for `relativeTime`. Pin one locale so numbers and dates agree (dates are fixed `en-US`, numbers follow the browser).
- **Forgiving headers** — `transformHeader: h => h.trim()` (and maybe case-insensitive matching / aliases like `Actors` → `Actors/Actresses`): an Excel round-trip that adds spaces currently triggers "missing required columns".
- **Read `FIELDNAMES` from the `.py` file** — `parseSeriesCsv.test.ts` compares `CSV_COLUMNS` with a hand-copied `FIELDNAMES` list (v0.4.54); extract it from `series-search.py` (regex) so a generator-side change fails CI too.
- **Poster URL allow-list** — `posterUrl` reaches `<img src>` unchecked. Defense in depth: keep only `https:` URLs (optionally only `image.tmdb.org`), otherwise `''` → placeholder; warn as a soft notice. Prevents tracking pixels / `data:` blobs from a hand-edited or third-party CSV.
- **Settings versioning** — store `{ v: 1, … }`; a `migrate(old)` step lets future renames keep users' saved state instead of silently resetting it.
- **Property-based parser tests** — `fast-check`: arbitrary field strings never crash `toSeries`, unknowns always become `null` (never `0`/`NaN`), `seasonsWatched` always unique positive ints, quoting round-trips through `Papa.unparse`. Complements the example-based suite.
- **`activateOnKey` ignores auto-repeat** — holding Enter on a remaining `role="button"` element fires it repeatedly (show cards are links since v0.4.58) (`e.repeat`); skip repeats. (And Space should arguably fire on `keyup` like a native button — check with a screen reader.)
- **Convention nits** — `showsByYear` uses truthiness (`if (s.firstAirYear)`) where CLAUDE.md says `!= null`; `episodesWatched || 0` / `totalEpisodes || 0` guards are dead since the parser already defaults to `0`. Clean up in the `countBy` pass.

#### P3
- **Fuzzy search** — typo-tolerant scoring (small Levenshtein / trigram, no dependency) on top of `normalizeText` for the Shows search (`fuzzy.ts` already has bigram `similarity` for not-found matching), ranking exact > prefix > fuzzy. Only if plain substring proves annoying.
- **Single-pass library summary** — `summarize(data)` computing totals, distributions and maxima in one loop instead of ~20 separate passes across Dashboard / StatsBar / ChartsSection. Irrelevant at ~160 rows; revisit if opened local files (v0.4.70) turn out big.
- **`vitest bench`** for parser + derive on a synthetic 10k-row CSV — a regression guard, and the data for tuning `WORKER_MIN_CHARS` (1M chars today, a guess).
- **`lookup` → `Map`** — CSV-keyed maps could be `Map`s outright (no prototype issue by construction); `lookup` then only remains for static config objects like `LANGUAGE_NAMES` (which `Intl.DisplayNames` removes anyway).

### Constants (`src/constants/`)
Scope: `ui.ts` (+ `ui.test.ts`), `shortcuts.ts` (`SHORTCUTS`), `paths.ts` / `csvFile.ts`. Checked against the real CSV (159 shows): genres Drama 85 · Sci-Fi & Fantasy 73 · Action & Adventure 72 · Animation 56 · Comedy 48 · **Crime 26** · Mystery 19 · Documentary 4 · Family 4 · Kids 2 · War & Politics 1 · Reality 1; ratings 59 green / 88 amber / 9 red; statuses Ended 96 · Returning 51 · Canceled 12.

#### P1
- **`GENRE_COLORS` follows TMDB's TV genre list** — Crime (26 shows, 6th most common) renders as grey `default`, as do Documentary / Family / Kids / War & Politics / Reality. Meanwhile 6 of the 12 entries (Action, Fantasy, Thriller, Romance, Horror, Adventure) are TMDB *movie* genres that never occur in TV data. Replace with the 16 TV genres (Action & Adventure, Animation, Comedy, Crime, Documentary, Drama, Family, Kids, Mystery, News, Reality, Sci-Fi & Fantasy, Soap, Talk, War & Politics, Western), typed like `STATUSES` (`satisfies Record<TvGenre, …>`) with `KNOWN_GENRES` / `TvGenre` in `types/series.ts` (`genres: (TvGenre | (string & {}))[]`, data type stays free of UI imports), and keep the lookup fallback for anything else.
- **Typography scale** — ~60 inline `fontSize` literals across pages/components (11 ×20, 12 ×13, 13 ×9, 14 ×6, 10 ×3, 20 ×2). A `FONT = { micro: 10, caption: 11, small: 12, body: 13, emphasis: 14, stat: 20 }` (like `SPACING`) makes the scale visible and consistent; the "axis ticks 11" rule becomes `FONT.caption`.
- **Encode the gutter conventions** — CLAUDE.md says outer gutter `[16, 16]`, inner `[10, 10]`, but these are retyped everywhere and `10` isn't in `SPACING` (so `gap: 10`, `marginBottom: 10` stay raw). Add `GUTTER = { outer: [16, 16], inner: [10, 10] } as const` and an inner step to `SPACING`; then the convention is a constant, not prose.
- **Status display labels** — `ShowCard` hard-codes "Ongoing" and Dashboard hard-codes "New eps" for Returning Series. Add `label` / `short` to each `STATUSES` entry (e.g. Returning Series → "Airing"), so every badge reads from one table. Note "New eps" is shown for every unfinished Returning Series — it really means "not caught up"; pick honest wording (or base it on `lastEpisodeAirDate`).

#### P2
- **Colorblind-safe tiers** — rating/completion use green / amber / red, the classic deuteranopia trap, and 88 of 159 ratings sit in the amber middle tier. Options: a blue / amber / vermillion scale, or keep hue but always pair with shape (▲ ● ▼) or the number. Add a test asserting tier colors differ in lightness, not only hue.
- **Theme-owned card style** — `cardShadow(isDark)` / `cardStyle(isDark)` take a boolean and branch; theme-varying values belong on `Theme` (CLAUDE.md: "every color that varies by theme must come from the Theme object"). Move `cardShadow` (and radius) into each theme — Dracula could get a purple-tinted shadow — and `cardStyle(theme)` just reads it.
- **Status icon + description** — extend `STATUSES` with an icon (e.g. `SyncOutlined` Returning, `CheckOutlined` Ended, `StopOutlined` Canceled) and a one-line tooltip ("Canceled — no further seasons planned"). Tags and the donut legend then carry meaning beyond color (helps the colorblind point too).
- **Collision check between palettes** — Action & Adventure and Canceled are both red, Comedy gold equals Default Dark's `theme.star`, Returning Series green equals the "good" rating tier. A test (or doc table) listing semantic colors that must not coincide on the same screen (status vs genre on Show Detail).

#### P3
- **Split `ui.ts`** — it mixes layout (`SPACING`, gutters), color tables (genres, statuses, tiers), sort config and a breakpoint helper. `layout.ts` / `colors.ts` / `sort.ts` with `ui.ts` re-exporting during migration.
- **Named Dashboard limits** — `slice(0, 3)` recently watched, `6` continue watching / genres, `8` not started, `15` actors, `20` keywords are scattered literals; a `LIMITS` object documents them. The customizable Dashboard (v0.4.49) has a section table to hang them on (`DASHBOARD_SECTIONS` in `pages/dashboard/sections.ts` — e.g. a `limit` per row).
- **Genre icons** — optional icon per genre for chips and quick-switcher rows, alongside the color.
- **Data-driven rating tiers** — tiers relative to the library (top 25% green, bottom 10% red) instead of fixed 8 / 6, as a setting; makes the color mean "good *for you*". Keep fixed tiers as default.
- **Motion constants** — `0.25s ease` (BottomNav), `debounce={200}`, `300ms` / `500ms` save debounces (Shows filters, Custom theme / personal notes), `200ms` dev CSV reload debounce, 30 s refresh-on-return age, `800ms` anchoring guard, `NavProgress`'s 150ms delay + 4s width transition: `MOTION` / `TIMING` constants so reduced-motion handling can zero them in one place.

### Types (`src/types/`)
Scope: `series.ts` (`TvSeries`, `KNOWN_STATUSES` / `KnownStatus`, `NameValue`, `NameCount`), `filters.ts` (`Filters`, `SortKey`, `NumericSortKey`), `personal.ts` (`PersonalEntry`, `PersonalData`, `MineFilter`) — plus the compiler settings that decide how much the types can catch (`tsconfig.json`: `strict`, target/lib `ES2020`).

#### P1
- **Read-only data** — `TvSeries` fields and the context's `data` are mutable; every `.sort()` today runs on a fresh copy (checked), but one future `data.sort(...)` in a page would reorder the shared array and break "last row = most recent" everywhere — and silently stale `getTvIndex`'s per-array cache (v0.4.67), which assumes arrays never change. `readonly TvSeries[]` + `Readonly<TvSeries>` (and `readonly string[]` lists) makes that a compile error.
- **One unknown convention for strings** — numbers use `null` for unknown, but `firstAirDate`, `lastEpisodeAirDate`, `posterUrl`, `tagline`, `overview` use `''`, so consumers mix `!= null` and truthiness (`series.posterUrl && …`, `formatDate` checking `iso ?`). Make them `string | null` (dates validated as `YYYY-MM-DD` in the parser, e.g. a branded `IsoDate`), matching the CLAUDE.md rule "consumers check `!= null`".

#### P2
- **Branded `TvId`** — `type TvId = number & { readonly __brand: 'TvId' }`, created only by the parser and a `parseTvId(param: string | undefined): TvId | null` for the route. `byId.get(index)` or `navigate(`/shows/${someCount}`)` stop compiling; the Show Detail `Number(id)` parse moves into one tested function.
- **Enriched series type** — `TvSeriesView = TvSeries & { progress: number; progressState: ProgressState; watchIndex: number; remainingMinutes: number | null }` computed once per data array next to `getTvIndex` (`progressOf` gives the state), so pages stop recomputing `episodesWatched / totalEpisodes` with their own edge-case handling.
- **Multi-select status** — `status: string` → `statuses: string[]` (repeated `?status=`), the one filter still single-valued; ship with settings versioning so saved filters / presets migrate.
- **Bump `lib` / `target` to ES2023** — unlocks `toSorted` / `toReversed` / `findLast` (immutable by construction, fits read-only data: `recentFirst` = `data.toReversed()`). All evergreen browsers support it; check the support target in README first.
- **`noUncheckedIndexedAccess`** — catches `chartColors[i]`, `buckets[idx].count++`, `entries[0][0]` (`topGenreByWatchTime`) and `warnings[0]` as possibly undefined. Expect a moderate number of fixes; most are real edge cases (empty arrays).
- **Type-level tests** — Vitest `expectTypeOf` for the guarantees the project relies on: `NumericSortKey` rejects a string field, `status` accepts any string but autocompletes known ones, `STATUSES` covers every `KnownStatus`, `SORT_LABELS` covers every `SortKey`. Today those guarantees are only "it compiled"; a refactor could silently weaken them.

#### P3
- **Runtime schema → inferred types** — one schema library (e.g. valibot, small) defining CSV row, settings and URL filters; types come from `InferOutput`. Removes hand-written validators in three places. Weigh bundle size vs the handful of hand checks.
- **Unified bucket type** — `{ range, count }`, `{ year, count }`, `{ decade, hours }`, `{ depth, count }`, `{ genre, pct }` alongside `NameValue` / `NameCount`: a generic `Bucket<K> = { key: K; value: number }` would let the chart registry idea render any distribution with one component. (Earlier review kept per-chart names deliberately — revisit only with the registry.)
- **`Theme` type in `src/types/`** — `themes.ts` holds both the type and the data; moving `Theme` (+ the `ThemeName` union) into `types/theme.ts` mirrors `series.ts` / `filters.ts` and lets `settings` validation import the type without the theme objects.
- **Template-literal route types** — `type AppPath = '/' | '/shows' | '/stats' | `/shows/${TvId}``; `navigate` wrapped in a typed `go(path: AppPath)` so a mistyped route (`'/show/'`) fails to compile.
- **`exactOptionalPropertyTypes`** — distinguishes "missing" from "`undefined`" in props like `StatCard`'s `suffix` / `precision`; low value today, worth enabling alongside the settings schema.

### Outside `src/`
Scope: `series-search.py` (+ `scripts/test_series_search.py`, `scripts/run-python.mjs`), `public/tv_series.csv`, build/test config (`vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `tsconfig*.json`), CI (`.github/workflows/ci.yml`), repo hygiene (`package.json`, `openspec/`, docs).

#### P1
- **Re-watch moves the row to the end** — row order *is* the watch history, but `CsvStore.update()` rewrites an existing row in place. Adding season 4 of a show first saved a year ago leaves it buried, so Dashboard "Recently Watched" / Shows `recentFirst` never show it. On update, move the row to the end (default on, with a "keep position" checkbox for metadata-only fixes).
- **Bulk metadata refresh** — TMDB status / total episodes / rating / last air date go stale (a "Returning Series" ends, new episodes air, so "New eps" and completion % drift). A "Refresh all" action (and `--refresh` CLI flag) re-fetches details for every row through the existing worker + parallel pool, updates TMDB fields only (never `Seasons Watched` / `Episodes Watched` / runtime watched) and reports changes ("12 updated: 3 now Ended, 5 have new episodes"). Row order untouched.
- **Node 20 is EOL (April 2026)** — CI still runs `node-version: 20`. Move to Node 22 LTS (or 24), add `"engines"` + `.nvmrc`, and update the CLAUDE.md lock-file rule (it pins "regenerate with npm 10 because CI is Node 20").
- **Dedupe Vite** — top-level `vite@5` vs Vitest's nested `vite@8` (with its own optional-peer esbuild) caused the `npm ci` lock failures twice (0.4.x, 0.4.11). Upgrading the app to the Vite major Vitest uses (and `@vitejs/plugin-react` / `vite-plugin-pwa` to match) collapses the two trees and removes that whole class of lock-file breakage.
- **Type-check + lint `e2e/` in CI** — `e2e/` is outside `tsconfig.json` and `eslint src`; CLAUDE.md documents a long ad-hoc `tsc` command instead. Add `tsconfig.e2e.json` (referenced from the root, `types: ["node"]`) so `tsc -b` covers it, and lint `e2e/` + `playwright.config.ts`.
- **Mark already-saved shows in the search table** — `series-search.py` already loads the CSV; show a ✓ / "saved (S1–S3)" column in the results `Treeview` so you don't open a show just to find it's already there.

#### P2
- **e2e list reads that wait** — `locator.evaluateAll` / `allTextContents` read the DOM once with no retry, so a read right after `goto` can see `[]` (the 0.4.77 My rating sort test). Make the `fixtures.ts` order helpers (`showCardOrder` / `showCardNames`) wait for a stable non-empty list (`expect.poll`) and use them everywhere; ditto `boundingBox()` reads (the flaky `skeletons` layout-shift check, BUG_BACKLOG).
- **Flake visibility** — a full `npm run e2e` (~314 tests, ~11 min) usually has 1–3 one-off failures (network blip, skeleton remount) that pass alone. CI `retries: 1` with Playwright's "flaky" status in the report keeps them visible without failing the build; locally keep retries 0.
- **Headless CLI** — `python series-search.py add "Severance" --seasons 1-2`, `refresh`, `list --missing-posters`. Same `TmdbClient` / `CsvStore`, no Tk; scriptable, and testable in CI without a display (unlike `test:gen`).
- **Python checks in CI** — `ruff` + `mypy` (or `pyright`) on `series-search.py` / `scripts/` plus pure-function tests (`new_row`, `us_certification`, `first_runtime`, `redact`, `CsvStore` against a temp dir) that don't need Tk. `test:gen` stays local for the widget-driven part.
- **Declare Python deps** — the script imports `requests` but there's no `requirements.txt` / `pyproject.toml`; a minimal `pyproject.toml` (requests, dev: ruff/mypy) with a pinned Python version documents setup in one place.
- **"Last Watched" column** — the CSV has no timestamp, so the app can't do timelines, streaks or "watched this year". The generator stamps `Last Watched` (ISO date) on every add/update; the app treats it as optional (`null` for old rows) and falls back to row order. Unlocks a whole class of features (year in review, watch-time over time). CSV contract change → update `FIELDNAMES`, parser, contract test together.
- **Episode-level progress** — season checkboxes can't express "halfway through S3". Optional per-season episode count in the season panel (stored as `S3:5` or a separate column), feeding `Episodes Watched` / runtime exactly.
- **TMDB v4 bearer token** — the v3 `api_key` travels as a query parameter (hence the `redact()` regex); a v4 read token goes in the `Authorization` header, never in URLs or exception text. Accept either via env.
- **Rolling CSV backups** — atomic writes protect against crashes, not against a wrong save. Keep the last N copies (`public/backups/tv_series-<timestamp>.csv`, gitignored) before each write; "Undo last save" button restores the newest.
- **Prettier check + Dependabot** — `format` only rewrites `src` locally; add `prettier --check` to CI (and cover `e2e/`). Dependabot / Renovate for npm + GitHub Actions + pip, grouped weekly — the lock-file rules above make small regular bumps safer than rare big ones.
- **Bundle budget** — antd + recharts dominate the bundle; `rollup-plugin-visualizer` once, then `manualChunks` (vendor-antd / vendor-charts) and a CI size check so Statistics' chart code doesn't land in the Dashboard chunk unnoticed.
- **React 19 / Recharts 3** — React 18.3 and Recharts 2 are a major behind; React 19 also changes the `set-state-in-effect` / StrictMode story CLAUDE.md documents. Spike in a branch with the e2e suite as the safety net.

#### P3
- **Public demo deploy** — GitHub Pages workflow building with a synthetic CSV (the dev demo set `src/demo/demoCsv.ts`, v0.4.70, written out as `dist/tv_series.csv`; the real CSV stays gitignored/private) → live demo link in README and screenshots that update themselves (`?theme=` makes per-theme shots easy). The base path is done (v0.4.29: `npm run build:pages` builds for `/tv-dash/` with the `404.html` fallback, `e2e:subpath` covers it) — what's left is the Actions workflow (`actions/deploy-pages`) and the demo CSV step. Visitors could then also open their own CSV (Data panel).
- **LAN dev server opt-in** — `vite.config.ts` sets `server.host: true`, so every `npm run dev` exposes the app (and the personal CSV) to the local network. Make it `npm run dev:lan` and keep `dev` on localhost.
- **Import from other trackers** — one-off importer (Trakt / TV Time / Netflix viewing-history CSV) that matches titles via TMDB search and writes rows in watch order; review screen for ambiguous matches.
- **Generator UX** — poster thumbnail + overview in the search results, dark-mode Tk theme matching the dashboard, keyboard-only flow (Enter search → ↓ select → Enter save → space toggles seasons).
- **Coverage report + thresholds** — `vitest --coverage` (v8) in CI with a floor for `src/utils` / `src/hooks`, uploaded as an artifact; keeps the extracted-hooks / pure-function ideas tested.
- **Tidy the root** — `features.txt`, `BUG_BACKLOG.md`, `IDEAS.md`, `CHANGELOG.md` and `series-search.py` all at top level; move docs into `docs/` and the generator into `tools/` (its `CSV_PATH` is script-relative, so update it and `test:gen` together).

