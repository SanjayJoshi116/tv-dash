# Bug Backlog

## Open

Found during the 0.4.14 ideas pass, the Entry / root OpenSpec proposals and later reviews (not fixed yet — each points to its `IDEAS.md` entry; IDEAS → Outside `src/`: 0.4.184 `/simplify` + `/code-review` fixes for 0.4.176–0.4.183; 0.4.181 `csv-backups`, 0.4.182 `last-watched-column` and 0.4.183 `episode-progress` applied and verified 2026-12-04 with 0.4.181–0.4.183: pytest 59 / 59, ruff + mypy clean, `test:gen` 55 / 55, lint + `format:check` green, unit 104 files / 1638 tests (1 `tvDataStore.test.ts` retry-timing failure under the parallel run, 86 / 86 alone; `src/data` untouched), build + bundle budget green (a probe file in `public/backups/` did not reach `dist`), targeted e2e 62 / 62 — show-detail, dashboard, data-source, export, real-csv, one worker — and e2e:pwa 5 / 5 (its backups are dropped from `dist`; the `public/` copy item below still holds for `tv_series.csv` / `*.bak`); IDEAS → Outside `src/`: 0.4.176 `generator-cli`, 0.4.177 `rewatch-moves-row` (fixes the re-watch row-order item) 0.4.178 `bulk-refresh`, 0.4.179 `saved-marker-search` and 0.4.180 `tmdb-bearer-token` applied and verified 2026-12-04 with 0.4.176–0.4.180: pytest 48 / 48, ruff + mypy clean, `test:gen` 47 / 47, unit 104 files / 1624 tests, targeted e2e 40 / 40 — real-csv, data-source, dashboard, export, one worker; IDEAS → Utils: 0.4.104–0.4.111 applied, verified and archived; 0.4.112–0.4.119 applied and verified 2026-12-02 — unit 92 files / 1417 tests, e2e 324 / 327 with 2 `personal.spec` 30 s timeouts passing on rerun and 1 stale `show-detail` poster expectation fixed, pwa 5, subpath 9, generator 38 / 38, lint / typecheck green; archived under `openspec/changes/archive/2026-12-02-*`, delta specs synced (new `poster-urls`, `shows-filters`); Utils follow-ups 0.4.120–0.4.124 applied and verified 2026-12-02 — lint green, unit 93 files / 1438 tests after one test-side fix (Fixed in 0.4.124), targeted e2e 146 / 146 after rerunning 4 cold-start failures; archived, delta specs synced (`number-formatting`, `csv-warnings`, `insights`); 0.4.125–0.4.131 (`exact-header-wins`, `exports-round-trip-property`, `fold-chart-passes`, `one-pass-search-index`, `close-match-suggestions`, `adaptive-worker-threshold`, `lazy-intl-formatters`) applied and verified 2026-12-03 — lint green, unit 95 files / 1467 tests after three fixes (duplicate headers: first column now really wins; did-you-mean option value readable for screen readers; jsdom `scrollIntoView` stub in a test), `FC_RUNS=2000` export property green, targeted e2e 127 / 127 after two test-side fixes and a cold-start rerun of `dashboard.spec`, build green; `fold-chart-passes` reverted by its bench gate (≈ 12–19 % < 30 %); archived under `openspec/changes/archive/2026-12-03-*`, delta specs synced (`csv-headers`, `quick-switcher`, `shows-filters`); IDEAS → Constants: 13 changes proposed 0.4.133, planned 0.4.134–0.4.146; 0.4.134–0.4.137 (`split-ui-constants`, `tv-genre-colors`, `typography-scale`, `gutter-constants`) applied and verified 2026-12-03 — lint green, unit 95 files / 1491 tests, build green; archived under `openspec/changes/archive/2026-12-03-*`, delta spec synced (new `genre-display`); `/simplify` + `/code-review` fixes folded in — no bugs found, nits fixed; 0.4.138–0.4.143 (`status-labels`, `colorblind-safe-tiers`, `theme-card-style`, `status-icons`, `palette-collision-check`, `dashboard-limits`) applied and verified 2026-12-03 — typecheck + lint green, unit 97 files / 1574 tests after three fixes (Show Detail `cardStyle` alias missed, a test regex, a Lab tolerance), build green, targeted e2e 176 / 176 (`custom-theme.spec` 2 batch failures, green on rerun); archived under `openspec/changes/archive/2026-12-03-*`, delta specs synced (new `status-display`, `semantic-colors`, `theming`); 0.4.144–0.4.146 (`genre-icons`, `relative-rating-tiers`, `motion-constants`) applied and verified 2026-12-03 — lint green after one fix (`GenreTag` icon built in render), unit 100 files / 1591 tests, build green, targeted e2e 210 / 210; archived under `openspec/changes/archive/2026-12-03-*`, delta specs synced (`genre-display`, `semantic-colors`); IDEAS → Types: 13 changes proposed 0.4.147, planned 0.4.148–0.4.160; 0.4.148–0.4.152 (`es2023-lib`, `readonly-data`, `null-unknown-strings`, `branded-tv-id`, `typed-routes`) applied and verified 2026-12-03 — lint green after two fixes (`useGo` useCallback shape, `summary.ts` spread-then-sort), unit 103 files / 1597 tests, build green, targeted e2e 204 / 204 (3 parallel-load failures green on rerun); archived under `openspec/changes/archive/2026-12-03-*`, no delta specs; 0.4.153 code-review fixes for them — typecheck + lint green, unit 103 files / 1597 tests; 0.4.154–0.4.158 (`series-view`, `multi-select-status`, `no-unchecked-indexed-access`, `exact-optional-props`, `theme-type-module`) applied 2026-12-03 — verified: typecheck + lint + build green, unit 103 files / 1610 tests, targeted e2e 210 / 210 (4 `cross-navigation` load failures green on rerun), bench gate passed; archived under `openspec/changes/archive/2026-12-03-*`, delta specs synced (`shows-url-state`, `shows-filters`, `filter-presets`); 0.4.159 `/simplify` + `/code-review` fixes for them — typecheck + lint green, unit 102 files / 1596 tests; 0.4.160 (`bucket-type`) applied; 0.4.161 (`runtime-schema`) reverted by its gate — bundle +2.0 kB gzip passed, validator code +17 lines failed; 0.4.162 (`type-level-tests`) applied; 0.4.160–0.4.162 verified 2026-12-04: lint + typecheck + build green, unit 104 files / 1624 tests, targeted e2e 114 / 114 (7 specs; 6 load timeouts green on rerun — `personal.spec` "Statistics compares with TMDB" takes ~20 s alone and passes serially, times out at 30 s with 3 parallel copies); archived under `openspec/changes/archive/2026-12-04-*`, no delta specs; IDEAS → Types closed; IDEAS → Outside `src/`: 23 changes proposed 0.4.163, planned 0.4.164–0.4.186 — `rewatch-moves-row` (0.4.175) fixes the re-watch row-order item below; 0.4.164 `node-24-ci`, 0.4.165 `dedupe-vite`, 0.4.166 `e2e-typecheck-lint`, 0.4.167 `e2e-wait-helpers`, 0.4.168 `ci-flake-visibility` applied and verified 2026-12-04: lint + typecheck + build + build:pages green, unit 104 files / 1624 tests, `npm ci` (Node 24's npm 11.19) clean, full e2e twice 336 / 337 each (run 1: `personal.spec` "dropping an in-progress show" timed out at 33.5 s → marked slow; run 2: `personal.spec` notes pagehide-flush value missing once, 4 / 4 on repeat — BUG_BACKLOG), e2e:pwa 5 / 5, e2e:subpath 9 / 9; 0.4.164–0.4.168 archived under `openspec/changes/archive/2026-12-04-*`, no delta specs; 0.4.169 `/simplify` + `/code-review` fixes for them — lint + typecheck green, affected e2e 102 / 103 (one load flake), pwa 5, subpath 9; the 18 remaining changes planned 0.4.170–0.4.187; 0.4.170 `ci-format-dependabot` applied and verified 2026-12-04 (`format:check` in CI over `src` + `e2e`, one-off Prettier pass over 289 files — the code had never been run through `.prettierrc`, `endOfLine: auto` added for the CRLF checkout; `.github/dependabot.yml` npm dev / prod + actions, weekly); 0.4.171 `coverage-thresholds` applied and verified 2026-12-04 (`@vitest/coverage-v8`, `test:coverage`, CI runs it and uploads `coverage/`; floors `src/utils` 96 / 93 / 96 / 97 and `src/hooks` 80 / 70 / 84 / 82 (stmts / branches / funcs / lines, measured − 2)); 0.4.172 `bundle-budget` applied and verified 2026-12-04 (`npm run analyze` treemap; vendor chunk splits measured and not kept — each grew the shell + Dashboard first load; CI bundle budget per chunk, measured + 10 %); 0.4.173 `lan-dev-opt-in` applied and verified 2026-12-04 (`npm run dev` on localhost only, `npm run dev:lan` for the network); 0.4.174 `python-project` applied and verified 2026-12-04 (`pyproject.toml` + `.python-version` 3.13, ruff + mypy clean on `series-search.py` / `scripts/` / `tests/` with formatting and type-only fixes, `tests/test_core.py` pytest for the pure functions; CI `python` job, Dependabot pip); 0.4.170–0.4.174 verified 2026-12-04: lint + `format:check` green, `test:coverage` 104 files / 1624 tests with the new floors, build + bundle budget green, e2e 337 / 337 (first run 275 / 337 — `npm run analyze` had left `stats.html` at the repo root and the dev server served it for `/stats`; the treemap now goes to `reports/bundle-stats.html`, the 62 green on rerun), e2e:pwa 5 / 5, e2e:subpath 9 / 9, pytest 17 / 17, `test:gen` 38 / 38; archived under `openspec/changes/archive/2026-12-04-*`, no delta specs; 13 changes left, planned 0.4.175–0.4.187; 0.4.174 `/simplify` + `/code-review` fixes: Python deps in `requirements*.txt` with exact dev-tool pins (Dependabot-readable), bundle budget fails on a missing / duplicate chunk or an empty build, Prettier also covers `scripts/` + root configs, `preview:lan`, and two pre-existing `CsvStore` bugs (line breaks in quoted fields, non-atomic `append`) — re-verified: lint + format green, unit 1624 (`App.test.tsx` 1 load timeout, 16 / 16 alone), build + budget, targeted e2e 52 / 52, pwa 5, subpath 9, pytest 17, `test:gen` 38; 0.4.175 removes Dependabot (`.github/dependabot.yml`): for a single-user app its weekly grouped PRs (4 within hours of the 0.4.174 push — actions, pip, npm-dev, npm-prod — closed unmerged) cost more review and CI time than they save; dependencies are bumped by hand, GitHub's Dependabot alerts setting still flags vulnerable packages. The 13 remaining Outside `src/` changes shift one, to 0.4.176–0.4.188 (also in their proposals / task lists)). Contrast ratios are WCAG relative-luminance values against the theme's `contentBg` unless stated.

_0.4.89–0.4.95 (seven OpenSpec refactors) verified 2026-12-02: unit 88 files / 1309 tests, e2e 323 / 324 (+ pwa 5, subpath 9). The four first-run failures were test-side; the code review found two app bugs (see Fixed in 0.4.95), now fixed — unit 1312 tests._

- [ ] e2e `personal.spec` "notes typed and left at once are kept" — once in a full parallel run (2026-12-04, 0.4.168) the note typed right before a full navigation was missing on return (`#personal-notes` empty); 4 / 4 alone and with 4 parallel copies. The pagehide flush to IndexedDB likely loses a race under load; look at `useKeyedDebouncedSave`'s pagehide path / the IndexedDB write before the next page reads. Also in that run: the test takes 35–40 s with 4 copies (now `test.slow()`). Same kind of one-off under load (2026-12-04, 0.4.169 targeted run): `shows.spec` "saved views › delete with confirmation" (~18 s in a full run, 3 / 3 alone) — a candidate for `test.slow()` at the next timing run
- [ ] `ShortcutsHelp` — Escape pressed within ~300ms of opening the `?` cheat sheet doesn't close it: antd moves focus into the Modal only after its open animation, and Escape is handled there (immediate under reduced motion). Fix: `Modal` `autoFocus` / focus the dialog on open, or close on Escape from `GlobalShortcuts` while open. Found 2026-11-25 writing `e2e/shortcuts.spec.ts` (which waits for focus to move in)
- [ ] Build copies everything in `public/` into `dist/` — including the personal `tv_series.csv.bak` (and `tv_series.csv` itself), so deploying `dist/` as-is publishes them. Not in the service-worker precache, but downloadable. Exclude backups from the copy (or move them out of `public/`), and decide how the real CSV gets deployed. Found 2026-11-25 while checking the PWA build output
- [ ] e2e `fixtures.ts` console-error guard — a host network blip (`Failed to load resource: net::ERR_NETWORK_CHANGED`, Windows adapter change) fails whichever test is running (seen 2026-11-25 in `theme` / `custom-theme`, 1–3 per full run, all passing on rerun; `custom-theme.spec` failed 2 tests again in the 0.4.143 targeted batch, 9 / 9 on two reruns alone — cause not captured). Ignore that one network error in the guard (it's never app-caused), or retry once in CI
- [ ] High Contrast — unselected sidebar Menu items ("Dashboard", "Statistics") are nearly invisible (dark text on the black `Sider`); the selected item is fine. Found 2026-11-28 in the `add-shows-table-view` browser check. Add a sidebar Menu text check to the theme contract / `semantic-colors`
- [ ] e2e theme colors — one `toHaveCSS('background-color', …)` check failed once in a full run on 2026-11-27 (126 / 127; the failing test wasn't captured); a second full run and `theme` / `custom-theme` / `theme-override` × 3 (81 / 81) all passed. Likely the same timing as above or a color read before the theme applied — capture the trace on the next occurrence
- [ ] Dashboard Continue Watching / Not Started — dropped shows are left out of the cards, but **View all** (`?progress=…`) still lists them, so the list can be longer than the card suggests. No "not dropped" filter exists yet (IDEAS → Open follow-ups). Found 2026-12-02 in the 0.4.77 code review
- [ ] e2e `cross-navigation` — four tests (genre tag, Sci-Fi & Fantasy, actor, status) timed out at 30s in one full run on 2026-12-02 (0.4.87 verification); **repeated in the 0.4.95 run** (genre tag only, 8 / 8 when the file runs alone); the page in the failure snapshot was already correct, and all 8 pass when the file runs alone. Likely cold dev-server compiles under parallel load; the next full run (2 workers) passed 321 / 321 — capture the trace if it repeats with the default workers
- [ ] e2e `dashboard` CSV warning banner — all four tests (skipped rows, Copy, Show all, poster allow-list) failed in the first targeted run of the 0.4.124 verification, when they were the first tests against a cold dev server; 4 / 4 alone and 76 / 76 with `shows` on rerun. Same cold-compile pattern as `cross-navigation` above; a warm-up request (global setup) would cover both

## Fixed in 0.4.177

- [x] Generator `CsvStore.update` — updating an existing show rewrote the row in place, so a re-watched show never reached "Recently Watched" / `recentFirst` (row order is the watch history). An updated row now moves to the end; "Keep position" in the season panel / `add --keep-position` keeps it for metadata-only fixes (`rewatch-moves-row`)

## Fixed in 0.4.174

- [x] `series-search.py` `CsvStore` (pre-existing, found by the 0.4.174 `/code-review`): `load` without `newline=""` rewrote line breaks inside quoted fields on every save; `append` wrote in place (no temp file + `os.replace`, against the CLAUDE.md rule) and crashed on a bare relative path — fixed, with pytest cases for each
- [x] `npm run analyze` (0.4.172) wrote its bundle treemap to `stats.html` at the repo root; the dev server answered the `/stats` route with it, so 62 e2e tests on the Statistics page (and theme / title tests that open it) saw "Rollup Visualizer". Found in the 0.4.170–0.4.174 verification run; the treemap now goes to `reports/bundle-stats.html` (gitignored) and the 62 passed on rerun

## Fixed in 0.4.167

- [x] e2e `skeletons` "Dashboard: the first stat tile appears where its placeholder was" — failed twice in a row under parallel load (2026-12-04): one-shot `boundingBox()` reads → `stableBox` (passed both full runs 2026-12-04); `personal.spec` My-rating order read the cards once → `showCardOrder` (retrying)

## Fixed in 0.4.164

- [x] CI — `node-version: 20` was past end-of-life (April 2026): CI and local now use Node 24 (`.nvmrc`, `engines`), the lock is written with npm 11 (`node-24-ci`)

## Fixed in 0.4.159

- [x] `ShowDetailPage` — completion above 100 % for over-watched rows (Farming Life 24 / 13, Spartacus 6 / 1): Show Detail and the Shows table read the clamped `progressShare` since 0.4.154 (`series-view`), so they show 100 %; the parser notice stays
- [x] Show Detail — a show with an unknown total (0) but episodes watched was Completed yet read 0 % with a danger-tier bar: `progressShare` now gives 1 for it
- [x] `episodesLeft` — a negative, hand-edited watched count gave more episodes (and time) left than the show has (-2 of 8 → 10); the watched count is clamped at 0

## Fixed in 0.4.153

Found by the code review of 0.4.148–0.4.152.

- [x] `parseSeriesCsv` `toSeries` — a TV ID above 2^53 passed `Number.isInteger` and loaded, but `parseTvId` (Show Detail route, personal data, notes channel) takes safe integers only: the show couldn't be opened and its marks were dropped on reload — the parser now skips it as `invalid-id`
- [x] `parseSeriesCsv` date kind / `bad-date` notice — read the cell without `unguardCell`, so an older export's `'-2021` showed its apostrophe in the notice detail

## Fixed in 0.4.142

- [x] Default Dark / OLED Black — colors with different meanings were identical: poor-rating red = Canceled status red (ΔE 0), medium-rating amber and the rating star = Comedy genre gold (ΔE 0), good-rating green ≈ Returning Series green (ΔE 8.8) — tiers + star retuned (`#4eb031` / `#fbb84d` / `#e5413f`), a test keeps every status / common-genre / tier / star pair ΔE ≥ 15 in every theme (`palette-collision-check`)

## Fixed in 0.4.139

- [x] Every theme — good / medium / poor tier colors were told apart only by hue (Default Light / Solarized pairs ≈ 1.0:1 in luminance), unreadable with red-green color blindness or in grayscale — fills retuned in lightness, every pair ≥ 1.4:1, contract-tested (`colorblind-safe-tiers`)

## Fixed in 0.4.138

- [x] `ShowCard` — the Returning Series badge ("Ongoing") put `#fff` on `#52c41a` (~2.3:1, below 4.5:1), and the Dashboard Continue Watching tag said "New eps" for every unfinished Returning Series whether or not anything new aired — both now read "Airing", badge text `onHex` (`#141414`, 8.1:1) (`status-labels`)

## Fixed in 0.4.135

- [x] `constants/colors.ts` `GENRE_COLORS` — Crime (26 shows) and Documentary / Family / Kids / War & Politics / Reality render as grey `default`; 6 entries are TMDB movie genres that never occur — now TMDB's 16 TV genres, every one colored (Crime magenta, Action & Adventure orange instead of Canceled's red); movie-only entries dropped (`tv-genre-colors`)

## Fixed in 0.4.132

Found by the code review of 0.4.125–0.4.131.

- [x] A CSV starting with an empty line threw "CSV missing required columns: TV ID" (0.4.125 header pre-scan read the empty line as the header, and Papa only skips that line when `transformHeader` returns `''`)
- [x] Shows search: Enter with the pointer resting on "Did you mean …?" opened the show (rc-select activates the option under the pointer); it now opens only after ↓ / ↑ chose it
- [x] "Did you mean …?" appeared under a correct actor / creator match
- [x] Quick switcher show rows (and Did you mean) opened shows from a plain div, not a `ShowLink` (no new tab / copy link / prefetch)
- [x] The header pre-scan ran Papa over the whole text (its no-quotes fast path splits everything before `preview: 1`); it now reads only the first record

## Fixed in 0.4.124

Found while verifying 0.4.120–0.4.124.

- [x] `themeBootScript.test.ts` (test-side) — the new migration guard identified the painted theme by `contentBg` alone; OLED Black and High Contrast both use `#000000`, so OLED Black read as High Contrast (4 false mismatches). It now matches background + theme-color and throws unless exactly one theme matches
- [x] Statistics Top Genre tile vs the genre-share insight — on a watch-time tie they could name different genres (first-seen vs alphabetical); both use `sumBy` and the alphabetical tie rule now (0.4.123)
- [x] Chart tooltips read "1 shows" and counts in labels weren't grouped ("1234 shows"); the Top 10 by Watch Time axis read "312h" next to a "13d 0h" tooltip (0.4.122)

## Fixed in 0.4.114

- [x] `utils/a11y.ts` `activateOnKey` — holding Enter fired the action repeatedly, and Space fired on press. Now `{ onKeyDown, onKeyUp }`: Enter once (repeats ignored), Space on release with its keydown default-prevented (no caller yet, so nothing visible changes) (IDEAS → Utils P2, `activate-on-key-repeat`)

## Fixed in 0.4.111

Found in the first test run and the code review of 0.4.104–0.4.111 (all introduced by those changes unless marked).

- [x] `parseSeriesCsv.ts` `transformHeader` — a per-parse "first wins" set flagged every column as a duplicate (Papa calls `transformHeader` more than once per header), so every CSV failed with "missing required columns". Now stateless; Papa's own `Name_1` renaming keeps the first column
- [x] `CsvWarningBanner` — the title counted warnings as rows ("3 rows look inconsistent" for one row with three problems); it now counts distinct records
- [x] Notice messages carried values that change in normal use, so a dismissed banner came back after a regeneration; values moved to an unhashed `detail`
- [x] Header alias `ID` — a spreadsheet's row-number `ID` column before `TV ID` would have replaced the real IDs; alias removed
- [x] `settings.ts` `saveSetting` — a migration step that threw got the unmigrated settings saved with the current version, so the step never ran again; `migrateStored` keeps the stored version
- [x] `languageDistribution` — ties sorted by ISO code, not the displayed name, also deciding the top-10 cut
- [x] `relativeTime` — `numeric: 'auto'` said "yesterday" for 23 h on the same calendar day; now "1 day ago"
- [x] Shows search — a query that normalizes to nothing ("&") filtered nothing but showed a Search chip and counted as active; `searchActive`
- [x] `formatDate` (pre-existing) — loose dates such as `2021-5-3` were parsed in local time and showed the day before east of UTC; only strict `YYYY-MM-DD` is shown now, else `–`
- [x] `series-search.py` (pre-existing) — adding a season never refreshed Total Episodes / Seasons / Status / Last Episode Air Date, leaving rows that read "episodes watched exceed total episodes"

## Fixed in 0.4.95

Found in the first test run of 0.4.89–0.4.95 (all in tests, none in the app), and in the code review that followed (the first two are app bugs introduced in 0.4.93).

- [x] `csvCache.ts` `readBoot` — one transaction for the remembered file and the saved site copy meant a remembered record that can't be read back (Chrome: "Failed to read large IndexedDB value") failed the whole read: no saved copy at boot (offline: the error screen), and the bad record was never deleted, so every boot repeated it. Now `readBoot` reads the site copy on its own when the remembered record's read failed and reports `localUnreadable`; the store forgets that record
- [x] `tvDataStore.ts` saved-copy confirmations — `savedTextAt` was set before the text write landed; a write that failed (quota, the open timeout, a reset in another tab) left later 304s confirming a text that wasn't stored, so the next visit painted the older copy. `writeCachedCsv` now returns success and only the newest successful text write sets `savedTextAt`; until then a confirmation rewrites the text
- [x] e2e `skeletons` "Show Detail hero placeholder" — declared its own CSV; uses `TEST_CSV` rows 6 (poster) and 2 (none) as CLAUDE.md asks

- [x] `csvCache.test.ts` Blob tests — `rawPut` opened a database that didn't exist yet (version 1, no stores) and timed out; it now creates the current database first
- [x] `tvDataStore.test.ts` "a real File is remembered as its Blob" — the store tests run in jsdom, and Node's structured clone (inside fake-indexeddb) turns jsdom's `File` / `Blob` into a plain object, so the remembered entry read back as invalid. The test opens a Node `File` (`node:buffer`); browsers store a `File` as is
- [x] `tvDataStore.test.ts` "a file still being read when the user switches back" — since a local file is read inside the parse (v0.4.94) the read starts a tick later; the test waits for it before switching

## Fixed in 0.4.87

Found in the code review of the 0.4.79–0.4.87 working tree (before commit).

- [x] Progress chip — opening a second big file while the first still parsed showed the older file's name and hid the chip (and "opening") when the older one finished; only the newest open owns that state now
- [x] Progress chip — announced every percent to screen readers (live region text changed ~10×/s), covered the bottom nav's Statistics button on phones, and re-rendered the whole shell per update; now its own `OpenProgressChip` (store selector, static live text, offset above the bottom nav)
- [x] Data store — `stop()` left "opening" set; "Use the site's data" could revive after a stop + start (component-owned store only)
- [x] `?data=demo` — a demo set that no longer parses left the page loading forever with an unhandled rejection (pre-existing, carried over from the old hook)
- [x] `useDebouncedSave` built its facade in `useMemo` (CLAUDE.md refs rule); `StatisticsSkeleton` imported from `utils/` (skeleton import rule)
- [x] e2e `skeletons` "Shows: the first poster cell appears where its placeholder was" — `boundingBox()` of the first card returned `null` right after `toBeVisible()` once in a full run (2026-12-01, 0.4.77 pass); passed on rerun. Likely the card re-rendered / detached between the two calls (same first-load remount as the item above). Read the box with a retrying `expect.poll`, or fix the remount (IDEAS → Outside `src/` P2 "e2e list reads that wait") — failed in both 0.4.87 verification runs; the test now reads both boxes through a retrying `expect.poll`

## Fixed in 0.4.84

- [x] `ShowsSkeleton` / `StatisticsSkeleton` — on first load the skeleton grid can flash 1 column: the route's `HydrateFallback` skeleton is replaced by `DataGate`'s once the page code arrives, and `Grid.useBreakpoint()` is empty on that remount's first render (found 2026-12-01 via a flaky `skeletons` e2e, test fixed to keep the polled value) — fixed by `useBreakpoints` (`extract-ui-hooks`): breakpoints come from synchronous media queries, so the first render already has the right column count; e2e `skeletons` samples every frame

## Fixed in 0.4.79

- [x] `useTvDataSource` — **verify:** on SPA hosts (and possibly Vite dev) a missing `/tv_series.csv` returns `200` + `index.html`, reported as a confusing "missing columns" error (IDEAS → Hooks P1) — confirmed for Vite dev / preview too (`htmlFallbackMiddleware`); a web page is now classified as "not found" (`harden-csv-fetch`)

## Fixed in 0.4.78

Found in the code review of the 0.4.77 working tree.

- [x] `useTvDataSource.openFile` — a file still being parsed when the user switched to the site's data (or opened a newer file) published anyway and took the source back
- [x] `useTvDataSource` — the remembered file's save could land after "Use the site's data" deleted it, so the next visit showed the file again
- [x] Statistics "Where you disagree most" — listed shows rated the same as TMDB, as `−0.0`
- [x] `WatchPicker` — mood chips ignored Favorites only (a chip could match nothing); the toggle hid while still on after the last favorite was removed in another tab
- [x] `WatchPicker` — "every show is finished" when the unfinished shows were all dropped
- [x] Shows "Export CSV with my notes" — blank Notes cells before the notes finished loading
- [x] PWA — the `tvdash-data` CSV cache from older service workers was never deleted
- [x] e2e `data-source` "an unusable file…" — timed out under a full run (21 MB upload ~29s of 30s)

## Fixed in 0.4.77

Found in the 0.4.72–0.4.76 verification pass and its code review.

- [x] `useTvDataSource` — a file opened / dropped during startup was overwritten by the saved site copy (boot didn't know the user had picked a source)
- [x] PWA — the service worker's cached CSV answered when the server was unreachable and counted as a server confirmation (stale notice never shown, `savedAt` moved forward); the SW no longer caches the CSV
- [x] `useTvDataSource.refreshLocal` / `reconnect` — a re-check that finished after "Use the site's data" switched the source back to the local file
- [x] `useTvDataSource.switchToSiteData` — the local file's warnings stayed visible during the site reload (`warnings` is `[]` unless ready)
- [x] `useTvDataSource` full load — the 10s timeout also covered the parse, so a slow failing parse read as a timeout
- [x] e2e `dashboard` customizable layout — expected order included Favorites, which renders nothing without favorites (5 tests)
- [x] e2e `personal` My rating sort — names read before the cards rendered

## Fixed in 0.4.74

- [x] Personal notes — a note that couldn't be stored (localStorage full / blocked) was dropped silently and gone after a reload; now reported ("Couldn't save your note") and notes live in IndexedDB

## Fixed in 0.4.71

Found while implementing the personal notes (never released).

- [x] `PersonalProvider` — a note typed less than 500 ms before closing / reloading the tab was lost (the debounced save only flushed on React unmount, which an unload never runs) — now also flushed on `pagehide`

## Fixed in 0.4.66

- [x] `useTvData` — `HTTP 404: ` with a trailing colon when `statusText` is empty (HTTP/2); the timeout message blamed a missing file, which actually fails fast with a 404 — errors are now classified by cause with their own copy (`utils/dataError.ts`)

## Fixed in 0.4.65

Simplify + code review of 0.4.61–0.4.63.

- [x] `useTvData` refresh — a broken CSV was recorded as loaded before parsing; a second refresh reported success with stale data
- [x] `QuickSwitcher` — Enter confirming an IME composition opened a result
- [x] `BottomNav` — tap-to-top on a filtered Shows list kept the filters (desktop sidebar clears them)
- [x] `ShowGrid` (size=all) — stale pending keyboard focus could steal focus later; Tab back in skipped the last-focused card once it was off-window
- [x] `useHotkeys` — Ctrl/⌘ K was dead over other dialogs and the browser took the key
- [x] `ThemeToggle` — Custom preview rebuilt on every accent-picker pointer move
- [x] `FilterBar` — the phone filters drawer reopened after a rotation round trip

## Fixed in 0.4.64

Simplify + code review of 0.4.56–0.4.60.

- [x] `StatsBar` — Completed / Not Started tiles linked to a different list than they counted when the Statistics scope had another progress filter, and a 0 tile linked to an empty list
- [x] `RouteErrors` `PageError` — a page-code load failure while offline auto-reloaded onto the browser's offline page
- [x] `chartRows` — blank show names became empty links in the Top 10 / Rating vs Popularity tables
- [x] `ChartTableView` — single-show rows used `FilterLink` (prefetched Shows instead of Show Detail)
- [x] Rating vs Popularity table / tooltip — raw float rating instead of `formatRating`
- [x] `STATS_BAR_COLUMNS` — 6 compact tiles at `xl` fell below the ~170px minimum

## Fixed in 0.4.60

- [x] `StatCard` — tint built as `${color}40` / `${color}22` breaks on non-6-digit colors. **Real path:** Avg Rating falls back to `theme.chartText` (`#ccc` in Default Dark) when no show is rated → `#ccc40` is invalid, border/badge background dropped (IDEAS → Components "Robust tint colors") — fixed: `withAlpha` builds `rgba()` from 3- or 6-digit hex

## Fixed in 0.4.56

- [x] `ChartsSection` / Dashboard Ratings chart — Recharts tooltips use the default white box + grey cursor in Default Dark / Dracula (no `contentStyle`) — `tooltipProps(theme)` on every chart tooltip

## Fixed in 0.4.55 (2026-11-30)

Code review of 0.4.48–0.4.54.

- [x] Export CSV / JSON could fail or save an empty file in Safari / older Firefox: the Blob URL was revoked one tick after `click()`, before the browser read it. Now revoked after 40s (`REVOKE_DELAY_MS`)
- [x] Show Detail poster tint could push the hero's "Show more" link below 4.5:1: `tintBackground` now also checks opaque `extraText` colors, and Show Detail passes the rendered `colorLink`
- [x] Dashboard rendered blank (only the Customize button) when the visible sections all had nothing to show (e.g. only Continue Watching + Insights left, neither applicable) — the empty state now appears whenever nothing renders, with a matching message
- [x] Shows grid: returning to a list seen before (page 1 → 2 → 1, filter A → B → A) restored its old Tab-stop card instead of card 0; the list key is now every `tvId` in order (a re-sort with the same ends counts as new)
- [x] Show not found decoded the id twice (`/shows/a%2541` → "aA"): `useParams` already decodes, so the text, pre-filled search and `bestShowMatches` use the id as is (new `normalizeText`, no decoding)
- [x] Shows Export CSV right after a filter change could save the previous result (deferred filters); the file is now built from the current filters at click time
- [x] Blank show names: cards / Dashboard rows used `series.name` (empty label + empty `aria-label` on a focusable card) — now `showName(series)` (`Untitled show`)

## Fixed in 0.4.47 (2026-11-28)

Code review of 0.4.38–0.4.46:

- [x] Statistics scoped to genres (All) — a clicked genre replaced the scope's genres, so the Shows list was longer than the chart's count; it now joins them (Any mode: a listed genre narrows to itself)
- [x] Actors / Creators bars drilled to a `?q=` search that also matched other fields (list > bar count); no longer drillable
- [x] A list value repeated in one CSV row (genre, network, actor, creator, keyword) counted the show twice; `parseSeriesCsv` dedupes every list field
- [x] What should I watch? — a selected genre the new mode doesn't have stayed active after a mode switch with no visible button; dropped on mode change
- [x] Blank show names — Show Detail title / poster alt / More like this showed an empty string; Name sort put them first instead of under "Untitled show"
- [x] FilterBar chip keys could collide with a CSV value; Statistics tab-switch scroll entries bypassed the 50-entry cap

## Fixed in 0.4.46 (2026-11-28)

Browser checks of `add-more-shows-filters` / `add-shows-table-view` (task 4.1):

- [x] Links (Shows table names, Reset filters, every `<a>`) used antd's fixed blue — ≈ 3.5:1 on dark card surfaces (High Contrast, OLED Black, Default Dark…); now `colorLink` from the theme's primary, ≥ 4.5:1 on page and card (contract-tested)
- [x] FilterBar at 1280px with the sidebar open — the one-row layout (`xl`) truncated the sort select ("Recently …") and the genre-match switch; one row only from `xxl`

## Fixed in 0.4.37 (2026-11-27)

Code review of 0.4.31–0.4.37:

- [x] Shows — saved filters re-seeded an empty URL later in the same visit (after paging, Shows in the nav showed the saved filters instead of the unfiltered view); now once per mount
- [x] Shows — a failed CSV load rewrote a bookmarked `?page=N` to page 1; Retry now lands on it
- [x] `useScrollRestoration` — a same-path `REPLACE` in the restore frame (Shows URL correction right after Back) cancelled the Back / Forward scroll restore
- [x] `progressOf` — negative Episodes Watched (hand-edited CSV) counted as In progress, with `totalEpisodes` 0 → division by zero in Continue Watching's order
- [x] `parseFilters` — repeated `?genre=` values weren't deduped (duplicate React keys)
- [x] e2e `fixtures.ts` — option / label text was interpolated into a `RegExp` unescaped (`exactText`)

## Fixed in 0.4.35 (2026-11-25)

- [x] Show Detail / Dashboard — genre, status, network, creator, actor and keyword tags and the Top Genres / Watch Status bars were dead text: finding related shows meant going to Shows and retyping. They're links to the filtered Shows list now (`add-cross-navigation-links`)

## Fixed in 0.4.34 (2026-11-25)

- [x] Dashboard — Not Started "View all" opened the whole unfiltered catalogue, and Continue Watching had no way to see more than its top 6 (both open the progress-filtered Shows list now)
- [x] Shows — a filter combination with no results ("No shows match your filters") had no way out but the Reset link in the filter card ("Clear filters" button, keeps the sort)

## Fixed in 0.4.33 (2026-11-25)

- [x] Shows → Show Detail → Back landed on page 1 at the top, with filters only from localStorage (not in the URL: no shareable view, Back couldn't undo a filter). Shows state is in the URL now and `Content` scroll is restored per history entry on Back / Forward (`shows-url-state`)
- [x] e2e `spaNavigate` pushed `{}` history state, so every entry it made shared the initial entry's `'default'` key (found while adding per-entry scroll restore)

## Fixed in 0.4.30 (2026-11-25)

Code review of 0.4.24–0.4.29:

- [x] Custom theme — a pale / white accent on Light (or black on Dark) was used raw as `colorPrimary`: progress bars, highlights, the nav progress bar, area / rating charts and the active bottom-nav item became invisible. `colorPrimary` is now the readable chart color 0
- [x] Primary-button text — antd always uses white (`colorTextLightSolid`); on High Contrast's yellow that was ~1.9:1, and Dracula / Nord / Solarized Light / pale Custom accents also failed 4.5:1. Now white or black by contrast with the primary antd actually renders (`antdThemeConfig`), checked by the theme contract
- [x] Cross-tab sync — another tab's unrelated save within 300ms of a Custom accent change reverted this tab's picker / theme, then the pending save wrote the new accent anyway (tabs disagreeing)
- [x] Router — `createBrowserRouter` in a `useState` initializer: StrictMode made a second router that stayed subscribed to `popstate` and was never disposed (also one per `App` mount in tests)
- [x] `/` shortcut — pressed on Shows while its data / code was loading did nothing; a request for a Shows visit that never happened (replaced or failed navigation) focused the search on a later, unrelated visit
- [x] Relative build base (`--base=./`) — router basename `.` and a CSV URL that followed the current route
- [x] Header — Custom's picker + base switch + select overflowed the header on 320–360px phones (now a "Customize" popover below `md`)
- [x] Accent presets — `#6366f1` listed twice

## Fixed in 0.4.24 (2026-11-25)

- [x] Navigation — moving to a page whose code wasn't loaded yet swapped the current page for a full-content spinner (`Suspense` fallback); the current page now stays with a progress bar (`NavProgress`, data router)
- [x] Data router migration — React Router's error boundary only renders the `errorElement` for `error !== undefined`, so a page doing `throw undefined` escaped to the full-app recovery screen. Found by the spike's e2e before release; `UndefinedThrowGuard` keeps it in the layout

## Fixed in 0.4.23 (2026-11-25)

- [x] `index.html` — favicon `<link rel="icon" href="/tv.svg">` pointed at a file that didn't exist — `public/tv.svg` added (indigo TV, also the source of the PWA icons)
- [x] `RootErrorBoundary` — with the shell crashed, Reload kept serving the precached broken build: `UpdatePrompt` (inside the shell) couldn't apply the waiting fix and a plain reload doesn't activate it — Reload now calls `activateWaitingServiceWorker()` first (code review)
- [x] `UpdatePrompt` — long-open tabs / installed windows never checked for a new build, and a dismissed prompt never came back (hourly + on-visible update check, prompt re-shown on visibility); Reload in one tab reloaded every other prompted tab unannounced, dropping a pending debounced filter save (`onNeedReload` — others are told instead) (code review)
- [x] Service worker — `/tv_series.csv` opened in a tab got the app shell ("Page not found") via the navigation fallback (`navigateFallbackDenylist` for file extensions); a slow-but-online CSV fetch (> 3s) silently fell back to the cached copy (timeout 8s) (code review)
- [x] `OfflineNotice` — "showing saved data" with nothing loaded (offline first visit) — "You're offline" then (code review)

## Fixed in 0.4.21 (2026-11-25)

- [x] Second dashboard tab kept the old theme until reloaded after a theme change in another tab — now synced live via the `storage` event (`subscribeSettings`); corrupt values ignored (OpenSpec `sync-settings-across-tabs`)

## Fixed in 0.4.20 (2026-11-25)

- [x] Rating badges (`ShowCard`, Show Detail) — white text on tier fills: 2.27:1 on green `#52c41a`, 1.9:1 on amber `#faad14` — now the theme's `tiers.*.onFill` (≥ 4.5:1 vs the fill, contract test + e2e) (OpenSpec `add-semantic-theme-colors`)
- [x] Default Light — rating / completion tier colors on `#f5f5f7` were green 2.08:1, amber 1.75:1 — now `#237804` (5.13:1) / `#a05e00` (4.71:1) / `#cf1322` (5.12:1)

## Fixed in 0.4.19 (2026-11-25)

- [x] Mixed-case URL (`/Stats`) → right page, but "Page not found" title + no nav highlight (`normalizePath` lowercases)
- [x] `RootErrorBoundary` / `RouteErrorBoundary` — `throw undefined` / `throw null` re-rendered the crashing tree → blank page; `String(error)` could throw on a null-prototype object (`hasError` + `errorMessage()`)
- [x] `?reset` — boot script painted the saved theme first, then React switched to System (flash); boot script now skips the saved theme with `reset`
- [x] `consumeResetParam` — `URLSearchParams.delete` rewrote the other params (`debug` → `debug=`, `%20` → `+`); now raw segments
- [x] `AnimatedPie` — turning reduced motion off while Statistics was open hid both legends for the replayed animation (latched)
- [x] `pageTitleFor` — blank show Name → empty header / ` · TV Dashboard` tab (`Untitled show`)
- [x] Theme boot script injected before `<meta charset>` (`head-prepend` → `head`)
- [x] `findShow` — `/shows/0x1`, `/shows/1e0`, `/shows/01` resolved to show 1 (`Number()` quirks; pre-existing) — canonical ids only
- [x] Default Light — chart colors below the 3:1 for graphics on `#f5f5f7`: lime `#65a30d` 2.84:1 → `#4d7c0f` (4.59:1), and amber `#d97706` 2.93:1 → `#b45309` (4.61:1) — the second one was missed by the ideas pass and caught by the new theme contract test (`themes.test.ts`, OpenSpec `refactor-typed-theme-provider`)

## Fixed in 0.4.17 (2026-11-25)

- [x] Accessibility — the OS "reduce motion" setting was ignored: every chart replayed its entry animation on each tab switch, the pie legend faded in, antd components animated and the mobile bottom nav slid on every scroll-direction change. All off under reduced motion now; the pie legend no longer waits for `onAnimationEnd` (which never fires without animation) (`respect-reduced-motion`)

## Fixed in 0.4.16 (2026-11-25)

- [x] App shell — a render error outside a page (`ThemeProvider` / `ConfigProvider` / `TvDataProvider` / router / `AppLayout`) left a blank white page with no way out, and bad saved settings survived a reload. Now `RootErrorBoundary` shows a recovery screen (Reload / Reset saved settings) and `?reset` clears settings before the app starts (`add-root-error-safety-net`)

## Fixed in 0.4.15 (2026-11-25)

- [x] Theme — Light / Dracula users saw a dark or white flash before React mounted (`index.html` had no background); now an inline boot script generated from `themes.ts` paints the theme first (`add-system-theme-and-color-scheme`)
- [x] Theme — scrollbars (`Content` is the scroll container), autofill and native controls stayed light in the dark themes; `<html>` now gets the theme's `color-scheme` + background
- [x] Theme — first visit always landed on Default Dark regardless of the OS setting; new default is System (follows `prefers-color-scheme`)
- [x] Show Detail header said `Show Detail` instead of the show name, and every tab / history entry was just `TV Dashboard` (`add-route-document-titles`)
- [x] `e2e/dashboard.spec.ts` — Highlights navigation test flaky (~1 in 3): `toHaveURL` passed before the lazy Show Detail page committed, so `goBack()` raced the pending render, which then stole focus from the next card. Now waits for the page title too
- [x] `main.tsx` — missing `#root` gave React's opaque `Target container is not a DOM element` (`tidy-root-entry`)

## Fixed in 0.4.13 (2026-11-24)

- [x] `series-search.py` — `CsvStore.update` could truncate the CSV (open "w", then a bad extra-field row raised mid-write)
- [x] `series-search.py` — Excel UTF-8 BOM hid existing rows → duplicate TV IDs appended
- [x] `series-search.py` — same season counted twice (two panels / file changed while fetching)
- [x] `series-search.py` — save errors only printed to the console (no dialog)
- [x] `ShowDetailPage` — stat tile values clipped / overflowing at 600–1250px (regression within 0.4.13)
- [x] `package.json` — `test:gen` assumed a `python` command
- [x] `series-search.py` — network calls blocked the Tk main thread (window froze during search / save / season fetches)
- [x] `series-search.py` — API key could appear in an error dialog (request URL in the error text)
- [x] `series-search.py` — a failed Next / Prev left the page counter on the new page while the table showed the old one
- [x] `series-search.py` — Next / Prev paged whatever was typed in the entry, not the search on screen

## Fixed in 0.4.11 (2026-11-24)

- [x] `ThemeToggle.tsx` — `Select` had no `id` / accessible label (form-field convention)
- [x] `series-search.py` — Enter / Next / Prev mid-load desynced the page counter from the table (regression from 0.4.10)
- [x] `series-search.py` — failed season fetch saved the season with 0 episodes, blocking re-add
- [x] `derive.ts` `completionByGenre` — plain-object map indexed by CSV genres (`__proto__` / `constructor`)
- [x] `parseSeriesCsv` — fractional / huge `Seasons` (freeze or "2 / 2.5" on Show Detail)
- [x] `parseSeriesCsv` — zero / negative `Episode Runtime` shown as "-5 min"
- [x] `package.json` — `antd ^5.17.0` allowed versions without `Tabs` `destroyOnHidden`

## Fixed in 0.4.10 (2026-11-24)

- [x] `series-search.py` — saved seasons unchecked in the season picker (regression within this pass)
- [x] `series-search.py` — appends ignored the existing header (values under wrong columns)
- [x] `series-search.py` — Tk dialogs opened from worker threads
- [x] `series-search.py` — overlapping searches via Enter during a load
- [x] `series-search.py` — `—` saved as Seasons / Episode Runtime
- [x] `series-search.py` — buttons stuck disabled after a thread error
- [x] `series-search.py` — failed fetch reported as "All seasons already saved"
- [x] `series-search.py` — search terms not URL-encoded
- [x] `eslint.config.js` — `dist/` linted by `eslint .` / editors (regression within this pass)

## Fixed in 0.4.9 (2026-11-24)

- [x] Year "0" shown for a missing first-air year (ShowCard, Dashboard, Show Detail); Year ↓ sort treated 0 as a real year
- [x] Dashboard Not Started list showed "★ 0.0" for unrated shows
- [x] Show Detail "Seasons Watched N / 0" for a missing season count
- [x] Show Detail showed an "N/A" age-rating / language tag
- [x] `parseSeriesCsv` — duplicate / invalid Seasons Watched entries inflated the count ("1,1,2" → 3)
- [x] `SortKey` without a `SORT_OPTIONS` entry compiled but silently vanished (and reset saved sort)

## Fixed in 0.4.8 (2026-11-24)

- [x] `FilterBar` — status filter offered statuses absent from the data (always 0 results); unknown statuses not selectable
- [x] `ui.ts` — status/genre lookups returned inherited `Object.prototype` members for keys like `constructor`, skipping fallbacks (also in `derive.ts` count maps)
- [x] `ui.ts` — Canceled drawn in two different reds (bar vs Tag)
- [x] `DashboardPage` — unknown statuses drawn in Ended grey (Statistics used a theme color)
- [x] `ui.ts` — literal status keys not type-checked (typo → `undefined` color)

## Fixed in 0.4.6 (2026-11-24)

- [x] `parseSeriesCsv` — skipped rows were console-only; shows could silently vanish (now a warning banner; all rows skipped is fatal)
- [x] `parseSeriesCsv` — empty CSV showed "Unable to auto-detect delimiting character" instead of the empty state
- [x] `parseSeriesCsv` — duplicate TV IDs accepted (duplicate keys, unreachable `/shows/:id`, double-counted stats)
- [x] `parseSeriesCsv` — skip warnings named the wrong line after a multi-line Overview
- [x] `derive.ts` `truncate` — split emoji surrogate pairs; `max < 2` returned a longer string

## Fixed in 0.4.4 (2026-11-24)

- [x] `parseSeriesCsv` — broken quote silently dropped every later row (regression from 0.4.3's row-skipping)
- [x] `useTvData` — retained `refetch` called after unmount started a fetch and set state
- [x] `useTvData.test.ts` — no coverage for stale-response handling; calls outside `act()`; stubbed `fetch` never removed

## Fixed in 0.4.3 (2026-11-24)

- [x] `TvDataContext` — editing the provider file in dev could crash an open page (Fast Refresh recreated the context)
- [x] `TvDataContext` — consumer outside the provider got a fake endless loading state
- [x] `useTvData` — one malformed CSV row failed the whole load for every page
- [x] `useTvData` — blank/invalid `TV ID` → duplicate keys, `/shows/0` or `/shows/NaN`
- [x] `useTvData` — failed refetch left stale data next to the error

## Fixed in 0.4.2 (2026-11-24)

- [x] `ShowCard` — no 404 poster fallback (now renders `PosterThumb`)
- [x] `ChartsSection` — pie legends visible while pies replay after tab revisit
- [x] `ChartsSection` — Status donut fallback colors could match Returning Series / Canceled
- [x] `ChartsSection` / `derive.ts` — watch-time tooltip showed fractional minutes ("2h 5.5m")
- [x] `AppLayout` — new page opened at previous scroll offset
- [x] `AppLayout` — mobile bottom nav stuck hidden after desktop round-trip (incl. scroll-anchoring re-hide)
- [x] `AppLayout` — trailing-slash URLs: no nav highlight, generic title
- [x] `AppLayout` — React padding shorthand/longhand rerender warning
- [x] `RouteErrorBoundary` — error cleared in the same commit as a navigation crash
- [x] `StatsBar` — Hours Watched could differ by 1h from Dashboard
- [x] `StatsBar` — hover text showed unrounded value

## Fixed in 0.4.1 (2026-11-23)

- [x] `DashboardPage` `PosterThumb` — no 404 fallback
- [x] `DashboardPage` — Avg Rating card red when no ratings
- [x] `DashboardPage` — Highlights / Continue Watching / Recently Watched cards not keyboard accessible
- [x] `ShowsPage` — pagination bar (and size picker) vanishes when page size > result count
- [x] `ShowsPage` — last filter change lost on navigate (debounced save cancelled on unmount)
- [x] `ShowsPage` — saved genre/status absent from data filters to 0 results
- [x] `ShowDetailPage` — air dates one day early west of UTC; "Invalid Date" on bad input
- [x] `ShowDetailPage` — overview stays expanded across shows
- [x] `ShowDetailPage` — no "Show more" on narrow screens (length-based check)
- [x] `AppLayout` / `NotFoundPage` — `/shows/12/extra` showed "Show Detail" header + Shows nav highlighted
- [x] Unknown routes rendered blank (no 404 route)
- [x] Page crash / failed lazy chunk white-screened the app (no error boundary)
- [x] `settings.ts` threw on blocked/full storage; non-object JSON passed through
