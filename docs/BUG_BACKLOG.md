# Bug Backlog

## Open

_Last updated 2026-12-08 (v0.4.243: `personal.spec.ts` export test `test.slow()`; v0.4.242: CI bundle budget for `index` re-measured; v0.4.241: the 10 entries from the `/code-review` of 0.4.233–0.4.240 and the 4 found in the verification of 0.4.226–0.4.240 fixed; `custom-theme` load one-off seen again)._ Bugs found in ideas passes, OpenSpec proposals, reviews and test runs, not fixed yet; an item with a planned fix points to its `IDEAS.md` entry. Each release's verification (test counts, reruns, flakes seen) is in [CHANGELOG.md](../CHANGELOG.md); the fixes are listed below by version. Contrast ratios are WCAG relative-luminance values against the theme's `contentBg` unless stated.

- [ ] e2e `data-source` "a picked file replaces the shows in place, is named in the panel and survives a reload" — timed out once in the targeted run for 0.4.221–0.4.225 (2026-12-07, 11 / 12; already `test.slow()`) at `openViaPanel`'s `waitForEvent('filechooser')` while the spec's other tests ran in parallel; 3 / 3 alone (`--repeat-each=3`). The changes touched no file-picker code. Second occurrence: check whether the Data panel's open button is clickable before the chooser wait starts
- [ ] e2e `shows.spec` "saved views" — times out under parallel load: "delete with confirmation" once in 2026-12-04's affected-spec run (0.4.169, 3 / 3 alone), and again on 2026-12-05 as the only failure (100 / 101) of the targeted run for 0.4.196–0.4.200 (green alone; the changes touched no saved-views code). Two occurrences: look for a wait on an animation or a fixed timeout in the spec before raising its timeout
- [ ] e2e `personal.spec` "notes typed and left at once are kept" — once in a full parallel run (2026-12-04, 0.4.168) the note typed right before a full navigation was missing on return (`#personal-notes` empty); 4 / 4 alone and with 4 parallel copies. The pagehide flush to IndexedDB likely loses a race under load; look at `useKeyedDebouncedSave`'s pagehide path / the IndexedDB write before the next page reads. Also in that run: the test takes 35–40 s with 4 copies (now `test.slow()`). Same kind of one-off under load (2026-12-04, 0.4.169 targeted run): `shows.spec` "saved views › delete with confirmation" (~18 s in a full run, 3 / 3 alone) — a candidate for `test.slow()` at the next timing run
- [ ] `ShortcutsHelp` — Escape pressed within ~300ms of opening the `?` cheat sheet doesn't close it: antd moves focus into the Modal only after its open animation, and Escape is handled there (immediate under reduced motion). Fix: `Modal` `autoFocus` / focus the dialog on open, or close on Escape from `GlobalShortcuts` while open. Found 2026-11-25 writing `e2e/shortcuts.spec.ts` (which waits for focus to move in)
- [ ] e2e `theme` / `custom-theme` one-offs (one entry: same specs, every cause uncaptured) — (a) the `fixtures.ts` console-error guard fails whichever test is running on a host network blip (`Failed to load resource: net::ERR_NETWORK_CHANGED`, Windows adapter change; seen 2026-11-25 in `theme` / `custom-theme`, 1–3 per full run, all passing on rerun); (b) one `toHaveCSS('background-color', …)` check failed once in a full run on 2026-11-27 (126 / 127; the failing test wasn't captured) — likely the cause fixed in 0.4.195 (see below); reopen if a `background-color` check fails again; (c) `custom-theme.spec` failed 2 tests in the 0.4.143 targeted batch, 9 / 9 on two reruns alone; again 2026-12-07 (0.4.240, 13 specs in parallel): "Custom shows the picker + base switch only while selected" failed in `pickTheme`, 1 / 1 alone. Fix for (a): ignore that one network error in the guard (it's never app-caused), or retry once in CI. For (b) / (c): capture the trace on the next occurrence
- [ ] High Contrast — unselected sidebar Menu items ("Dashboard", "Statistics") are nearly invisible (dark text on the black `Sider`); the selected item is fine. Found 2026-11-28 in the `add-shows-table-view` browser check. Add a sidebar Menu text check to the theme contract / `semantic-colors`
- [ ] Dashboard Continue Watching / Not Started — dropped shows are left out of the cards, but **View all** (`?progress=…`) still lists them, so the list can be longer than the card suggests. No "not dropped" filter exists yet (IDEAS → Open follow-ups). Found 2026-12-02 in the 0.4.77 code review
- [ ] e2e cold dev server under parallel load (one entry: `cross-navigation` and the `dashboard` CSV warning banner) — `cross-navigation`: four tests (genre tag, Sci-Fi & Fantasy, actor, status) timed out at 30s in one full run on 2026-12-02 (0.4.87 verification), **repeated in the 0.4.95 run** (genre tag only) and as 4 load failures in the 0.4.154–0.4.158 run; the page in the failure snapshot was already correct, all 8 pass when the file runs alone, and a full run with 2 workers passed 321 / 321. `dashboard` banner: all four tests (skipped rows, Copy, Show all, poster allow-list) failed in the first targeted run of the 0.4.124 verification, as the first tests against a cold dev server; 4 / 4 alone and 76 / 76 with `shows` on rerun. Fix: a warm-up request in a Playwright global setup (compiles the pages before the first test); capture the trace if it repeats after that
- [ ] Progressive first paint — consumers that don't opt out of partial data still treat a big file's first rows as the whole library: the relative rating tiers (`useRatingScale`, "relative to my library") are computed from the first 5 000 rows and change once the full data is in. A `partial` status of its own in `LoadState` (lists opt in) would make every consumer decide. Found 2026-12-05 in the 0.4.209 `/simplify` review
- [ ] "Copy diagnostics" — a failed refresh is logged twice (`refresh · failed` from `onRefreshFailed`, `refresh · not-applied` from the `refresh()` wrapper). Found 2026-12-05 in the 0.4.209 `/simplify` review
- [ ] e2e `personal.spec` "notes in IndexedDB › old-format notes are moved: shown, exported, and gone from localStorage" — `toHaveValue` failed once under parallel load (2026-12-06, 0.4.220, 4 specs, 98 / 99); 1 / 1 alone. Notes migration, untouched by `page-links-transition`; cause uncaptured
- [ ] e2e `quick-switcher.spec` "an exact name match → no "Did you mean"" — failed once under parallel load (2026-12-06, 0.4.220, 5 targeted specs, 74 / 75); 1 / 1 alone. Keyboard + typing only, no click path, so not from `page-links-transition`; the error was lost to the rerun (cause uncaptured)
- [ ] e2e `shows-url.spec` "a single-status link from an earlier version still works; a stale status is dropped alone" — timed out once under parallel load (2026-12-05, 0.4.209, `data-source` + `shows-url` run), green alone; the change touched only partial-data paths it doesn't reach. Watch for a second occurrence

## Fixed in 0.4.243

- CI red on 0.4.242: e2e `personal.spec.ts` "export → delete → import" hit the 30 s test limit (no download event in time; retry: favorite still on when the limit ran out). Trace of a local repro: navigation 18 s on a loaded dev server, the whole test ~37 s. No app bug found; the test now runs under `test.slow()` like its siblings

## Fixed in 0.4.242

- CI red on 0.4.241: bundle budget, `index` 380.2 kB gzip vs 379.8 — the 10 % headroom used up by the features since the last measurement (no new dependency); budget re-measured from the CI figure (428,314 B). What grew `index` was not broken down

## Fixed in 0.4.241

Found by the `/code-review` of the uncommitted 0.4.233–0.4.240 working tree (before commit).

- Status colors per theme (0.4.238): a shifted status color landed almost on a tier fill (Default Light / Custom light Returning Series `#43a015` vs success `#2fa005`, ΔE 5.6; Dracula Canceled `#f63640` vs danger `#ff5555`, ΔE 10.0). `statusColor` takes the theme's tier fills + star (`statusAvoidColors`) and keeps shifting a known status until it is also ΔE ≥ 15 (`STATUS_MIN_DELTA_E`) from each: `#3a8912` (ΔE 15.7; 4.05 / 4.41:1) and `#f86b73` (ΔE 16.9; 4.98 / 4.05:1). No floor lowered (reviewed by eye 2026-12-07: Dracula Canceled is a lighter, salmon red, still read as red)
- Dashboard Highlights (0.4.233): a small library could get a "No data" card while candidates with a show remained; the fill takes repeated shows first, show-less candidates last
- Data panel, notes section (0.4.237 / 0.4.240): the backup and persistence lines went stale once the panel had been opened; the section is remounted per opening (`key={now}` in `DataSourceButton`), so the record, "today" and the persistence state are read again
- Notes import (0.4.237): a restore in a fresh browser left "No backup yet" and brought the reminder; the file's `exportedAt` becomes `lastExportAt` when the file covers what is stored (`importedBackupTime`: not a future time, newer than the recorded backup, no older stored entry missing from the file)
- e2e `theme.spec.ts`: `selectOptions` imported (TS2552)
- e2e `semantic-colors.spec.ts`: the slice fills are read with `stableList` (one-shot DOM read lint rule)
- Unit `ShortcutsHelp.test.tsx`: expects the nine Show Detail labels
- Unit `QuickSwitcher.test.tsx`: option texts are read without `aria-hidden` parts (the poster initial, 0.4.227)
- Test fixture `stubStoragePersistence`: a `Proxy` over the real navigator (a spread copied nothing; an inheriting object throws in jsdom's getters)
- `CLAUDE.md`: 12,284 bytes (was 12,386; limit 12,288)

Found in the verification of 0.4.226–0.4.240 (screenshots, 2026-12-07):

- Shows grid card: the rating badge sat at the bottom left of the poster, under the "Completed" tag — antd's `Badge` passes `style` to its custom `count`, which `RatingBadge` doesn't take, so the `top: 8, right: 8` never applied (in the README `shows.png` since before 0.4.227). A plain positioned wrapper (`.show-card-rating`) puts it top right
- "What should I watch?" time control (0.4.229): "An evening" was cut to "An eve…" at 390 px and "Any time" at 360 px; on a phone (`xs`) the labels are "Any" / "Evening" (`PICKER_BUDGET_OPTIONS_NARROW`)
- Dashboard stat row on a phone: values wrapped inside the tile ("3,289" / "h"); the tiles are `compact` on `xs` (as on Statistics), and so is the skeleton's stat row
- `e2e:visual`: the four Statistics tab shots showed the same first screen at both viewports (the charts are below the fold); they are taken with the tab bar scrolled to the top of the content

## Fixed in 0.4.220

- CI red on 0.4.219: `format:check` found 3 unformatted files (`RouteErrors.tsx`, `posterMorph.test.ts`, `viewTransitions.test.ts`), so the later steps never ran; formatted, and lint / build / bundle budget checked locally
- ShowLink to the show already open (since 0.4.216): a plain click (e.g. the quick switcher's recent show on its own page) cross-faded to the same page, against the "Same page" scenario, and stripped the still-mounted hero's morph name for the rest of its life; it now does nothing. Found by `/code-review`
- WatchOrderNav `[` / `]` (since 0.4.216): the old hero stayed named, so its poster slid into the next show's hero (a click only cross-faded); the keys clear the names first (`clearMorphNames`). Found by `/code-review`
- Statistics' Most-Watched Show tile opened its show through a raw `<Link>` (no prefetch, against the `ShowLink` rule): StatCard `showId` → `<ShowLink>`. Found by `/simplify`
- Page transitions (0.4.216): StatCard (Dashboard → Shows), ShowTable's name link, WatchOrderNav (show → show), Show Detail's not-found "Did you mean", NotFoundPage and the quick switcher's page rows swapped pages instantly, against the `motion-preferences` "Page transitions" requirement. The show links are `ShowLink`s (`plain={false}` keeps the link look), StatCard / NotFoundPage pass `viewTransition={!reducedMotion}`, a plain click on a quick-switcher page row goes through `useGo` (a row for the current page stays instant). Found by the 0.4.217 `/simplify` altitude review

## Fixed in 0.4.219

- Quick switcher spec drift (0.4.218): the `quick-switcher-commands` delta spec listed every Statistics chart group, Overview included; it now excepts the default group (the Statistics page itself), fixed before the archive
- Unit `KeptPage.render.test.tsx` timed out under a loaded parallel run (1 s `waitFor` default for the lazy Shows page; 4 / 4 alone); `setup()` waits up to 10 s

## Fixed in 0.4.218

- First Back from a show returned a freshly mounted list (0.4.215): the outlet's page was swapped for a new kept copy on the first open, resetting non-URL state (Continue order, More filters, the focused card)
- A render / code-load error in a kept page replaced the whole shell with the recovery screen (0.4.215); now the in-layout page error
- Opening a show listed twice on the Dashboard skipped the page transition: both posters carried the transition name (0.4.216)
- React Router's descendant-`<Routes>` warning whenever a list was kept (0.4.215)
- Sidebar shortcut hint as `aria-keyshortcuts="g s"` read as "G or S" (0.4.211)
- Quick switcher: "Statistics › Overview" duplicated "Statistics"; Refresh data said nothing when it couldn't run (0.4.213)
- Cheat sheet's quick-switcher label out of date; `CLAUDE.md` pointed `pageLink` / the URL codecs at the wrong files
- An interrupted page transition logged an unhandled AbortError (0.4.216; found by the 0.4.218 e2e run). The e2e risk noted for the hidden kept list (CSS locators over `#app-content`) and motion-on specs did not show in the targeted run

## Fixed in 0.4.217

- The e2e type check (`tsc -p tsconfig.e2e.json`) failed since 0.4.210: `utils/pageTitle.ts` imported the page table, pulling every page into the e2e program

## Fixed in 0.4.209

- "Use the site's data": a reload within the Undo window brought the file back (the forget waited for the offer to close)
- Progressive first paint: Shows dropped URL filters / clamped the page against the first rows, exported only the first rows and showed them as the total; the tab title said "Show not found"; a cancelled site load could leave partial rows up for good; another tab's saved copy could be taken over a remembered file's partial rows
- A CSV opened from the OS that couldn't be used was dropped silently; spreadsheet cells couldn't be pasted; a paste into antd Select's search box opened as a CSV; a Recent-list handle that can't be stored threw an uncaught error
- Found verifying 0.4.204–0.4.208: a Refresh during a remembered file's boot published the site's text as fresh (0.4.206); a second toast holder in the Data panel (duplicate React key)

## Fixed in 0.4.195

- [x] e2e `custom-theme` "an accent applies live and survives a reload" (CI on 0.4.194, 2026-12-05, failed on retry too): the expected Menu color was read mid-transition (189,31,71 / 191,30,68 vs the final 194,28,64) — the "turned red" poll passes during antd's background-color transition. `menuBg` now reads through `stableList` (settled), `{ once: true }` inside the poll

## Fixed in 0.4.194

- [x] Public demo not deployed after the 0.4.185–0.4.193 push — the Pages run failed at `configure-pages` (repo Pages setting off); Pages turned on (Source: GitHub Actions) and a manual run deployed it. Live at <https://sanjayjoshi116.github.io/tv-dash/>

## Fixed in 0.4.193

- [x] CI bundle budget — `insights` and `StatisticsPage` over budget after the 0.4.189 Recharts 3 upgrade (its Redux Toolkit / Immer state layer), which never re-measured them; both re-measured (measured + 10 %)

## Fixed in 0.4.192

- [x] Import — same-day ties followed file order while Netflix / Trakt list the newest first: the wrong season became the one in progress, and shows watched on one day were written in reverse order. Parsers now return events oldest first
- [x] Import — older history over a saved show replaced its newer Last Watched and moved the row to the end; the later date and the row's place now stay
- [x] Import — day-first Netflix dates misread (detected per file now); Trakt UTC timestamps counted on the UTC date (local now)
- [x] Import — the docs named Netflix's all-profiles `ViewingActivity.csv` (no `Date` column: every date lost); `NetflixViewingHistory.csv` is the supported file, the other is refused with a pointer
- [x] `CsvStore.batch()` backed up even when nothing was written (the first Undo then did nothing); it backs up at the first write now
- [x] Generator window Saved column keyed by the raw TV ID cell instead of `row_id` (pre-existing)
- [x] `src/themes.ts` failed `format:check` (CI) after 0.4.189 added `.ts` to its import — reformatted (verification)

## Fixed in 0.4.190

- [x] Parser — an `N/A` poster cell (older generator rows) raised an "unsafe-poster" notice, while every other column reads `N/A` as unknown: `posterDropped` now uses the same blank / `N/A` rule (`optStr`)
- [x] Generator — Total Episodes came from TMDB's show-level `number_of_episodes`, which can lag a new season or be wrong (a 1 for a six-episode miniseries) while Episodes Watched counts season episodes → "episodes watched exceed total episodes". Now raised to the sum of the real seasons' episode counts (`core.total_episodes`)

## Fixed by 0.4.181–0.4.187 (closed 2026-12-05, found already fixed while removing duplicates)

- [x] Build copied everything in `public/` into `dist/`, including personal leftovers, so deploying `dist/` as-is published them (found 2026-11-25). Fixed in parts: 0.4.181 `csv-backups` drops `public/backups/` from the build (`dropCsvBackups`, the build fails if any remain), 0.4.184 also drops `*.bak` and save temp files; how the CSV gets deployed was settled by 0.4.187 `demo-deploy` (the Pages build writes the demo set over `tv_series.csv`). A plain `npm run build` still copies your own `tv_series.csv`: by design, the app fetches it from there

## Fixed in 0.4.177

- [x] Generator `CsvStore.update` — updating an existing show rewrote the row in place, so a re-watched show never reached "Recently Watched" / `recentFirst` (row order is the watch history). An updated row now moves to the end; "Keep position" in the season panel / `add --keep-position` keeps it for metadata-only fixes (`rewatch-moves-row`)

## Fixed in 0.4.174

- [x] `tools/series-search.py` `CsvStore` (pre-existing, found by the 0.4.174 `/code-review`): `load` without `newline=""` rewrote line breaks inside quoted fields on every save; `append` wrote in place (no temp file + `os.replace`, against the CLAUDE.md rule) and crashed on a bare relative path — fixed, with pytest cases for each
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
- [x] `tools/series-search.py` (pre-existing) — adding a season never refreshed Total Episodes / Seasons / Status / Last Episode Air Date, leaving rows that read "episodes watched exceed total episodes"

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

- [x] `tools/series-search.py` — `CsvStore.update` could truncate the CSV (open "w", then a bad extra-field row raised mid-write)
- [x] `tools/series-search.py` — Excel UTF-8 BOM hid existing rows → duplicate TV IDs appended
- [x] `tools/series-search.py` — same season counted twice (two panels / file changed while fetching)
- [x] `tools/series-search.py` — save errors only printed to the console (no dialog)
- [x] `ShowDetailPage` — stat tile values clipped / overflowing at 600–1250px (regression within 0.4.13)
- [x] `package.json` — `test:gen` assumed a `python` command
- [x] `tools/series-search.py` — network calls blocked the Tk main thread (window froze during search / save / season fetches)
- [x] `tools/series-search.py` — API key could appear in an error dialog (request URL in the error text)
- [x] `tools/series-search.py` — a failed Next / Prev left the page counter on the new page while the table showed the old one
- [x] `tools/series-search.py` — Next / Prev paged whatever was typed in the entry, not the search on screen

## Fixed in 0.4.11 (2026-11-24)

- [x] `ThemeToggle.tsx` — `Select` had no `id` / accessible label (form-field convention)
- [x] `tools/series-search.py` — Enter / Next / Prev mid-load desynced the page counter from the table (regression from 0.4.10)
- [x] `tools/series-search.py` — failed season fetch saved the season with 0 episodes, blocking re-add
- [x] `derive.ts` `completionByGenre` — plain-object map indexed by CSV genres (`__proto__` / `constructor`)
- [x] `parseSeriesCsv` — fractional / huge `Seasons` (freeze or "2 / 2.5" on Show Detail)
- [x] `parseSeriesCsv` — zero / negative `Episode Runtime` shown as "-5 min"
- [x] `package.json` — `antd ^5.17.0` allowed versions without `Tabs` `destroyOnHidden`

## Fixed in 0.4.10 (2026-11-24)

- [x] `tools/series-search.py` — saved seasons unchecked in the season picker (regression within this pass)
- [x] `tools/series-search.py` — appends ignored the existing header (values under wrong columns)
- [x] `tools/series-search.py` — Tk dialogs opened from worker threads
- [x] `tools/series-search.py` — overlapping searches via Enter during a load
- [x] `tools/series-search.py` — `—` saved as Seasons / Episode Runtime
- [x] `tools/series-search.py` — buttons stuck disabled after a thread error
- [x] `tools/series-search.py` — failed fetch reported as "All seasons already saved"
- [x] `tools/series-search.py` — search terms not URL-encoded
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
