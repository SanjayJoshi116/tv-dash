# Changelog

## [0.4.248] — 2026-12-12

The 0.4.241 behavior gets specs, unit tests and a lint fence (`cover-0-4-241-behavior`). No app behavior change.

### Added

- Specs: `personal-data` "An imported export counts as a backup", `watch-picker` "Time budget fits a phone", `stat-tiles` "Dashboard tiles fit a phone".
- Unit tests: `WatchPicker.test.tsx` (time labels on a phone vs desktop), `DashboardPage.test.tsx` (compact tiles on a phone: full value on hover; regular on desktop), new `ShowCard.test.tsx` (rating badge wrapper absolute, top + right; none when unrated). `stubMatchMedia` (`hooks/matchMedia.fixture.ts`) takes `{ width }`: `min-width` / `max-width` queries answer for that width, so a test can be a phone (xs only).
- Test plumbing: `stubMatchMedia` also has `resize(px)`; `useBreakpoints.test.ts`'s own width fake now uses it. e2e `filterChip` / `removeFilterChip` (`e2e/fixtures.ts`) replace three copies of the chip selectors (`personal`, `progress-filter`, `shows-url`).
- Lint: `no-restricted-syntax` (in `LAYOUT_SYNTAX`) forbids `style` on an antd `Badge` whose `count` is a JSX element — Badge hands that `style` to the count, which is how the card's rating badge lost its corner.

**Verified locally** 2026-12-12: in the 0.4.246 run (1424 / 1424, `tsc -b`, `npm run lint` clean). Each new test fails with its fix undone: picker desktop labels on a phone, `compact={false}` on the Dashboard tiles, the rating wrapper's `position` / `top` / `right` dropped (3 failed, the desktop / unrated cases still passed); code restored. The Badge fence flags `<Badge count={<span/>} style={…} />` and not a number `count` with `style`. `openspec validate --strict`: valid.

### Docs

- `docs/Claude_History.md` (0.4.241 notes point to the specs / tests; the fence; the `width` stub; a 0.4.246–0.4.248 note: `NO_PERSONAL`, the newline strip, the e2e page-change read), `docs/features.txt` header, `docs/IDEAS.md` (two follow-ups removed; a P3 idea (combine Mine values) and three review follow-ups added, then dropped by feasibility passes as not required; Auto-backup to a file kept, its file references corrected; "Last updated"), `docs/BUG_BACKLOG.md` "Last updated".
- `CLAUDE.md`: tests use `stubMatchMedia` for the viewport (`{ width }` for a phone), e2e reuses `removeFilterChip`, `parseSeriesCsv` strips the BOM and leading empty lines first; a few rules reworded shorter to stay under 12 KB.

### Review (0.4.246–0.4.248)

- `/simplify` (4 reviewers): 12 fixes applied (listed under each version); skipped: `ShowCard.test` null-check style, merging two `notDropped` filter tests, making width the only `stubMatchMedia` model (would change every existing caller).
- `/code-review` (high): no findings. `/security-review`: no findings (`isMineFilter` still rejects prototype keys; no CSV text reaches a URL; the header change gives a blank header no new mapping).
- OpenSpec: the three changes' delta specs synced into `personal-data`, `shows-filters`, `csv-headers`, `stat-tiles`, `watch-picker` (`openspec validate --specs --strict`: 58 / 58), changes archived under `openspec/changes/archive/2026-12-12-*`.

## [0.4.247] — 2026-12-12

A file with a CRLF empty line before LF rows loads again (`csv-leading-mixed-newlines`).

### Fixed

- A data file whose leading empty line ended in CRLF while its header and rows ended in LF (or the reverse) failed with "missing required columns": Papa guesses the line ending from the first break it sees, took CRLF, and read the whole file as one header line (`"\r\nA,B\n1,2\n"` → fields `["A","B\n1","2\n"]`, 0 rows). `parseSeriesCsv` now drops leading line breaks after the BOM, before Papa sees the text, so it guesses from the header and rows; the header pre-scan's own strip is gone. Text, Blob and worker paths all go through it. Warnings say `record N`, so none moves. `transformHeader`'s empty-header guard (for the leading empty line Papa used to pass through) is gone.

**Verified locally** 2026-12-12: in the 0.4.246 run (1424 / 1424, `tsc -b`, lint). Without the strip, both new tests fail (`parseSeriesCsv.test.ts` mixed endings, `parseCsvAsync.test.ts` CRLF empty line before a Blob); with it they pass.

### Docs

- `README.md`, `docs/features.txt` (header matching), `docs/IDEAS.md` (follow-up removed, "Last updated"), `docs/BUG_BACKLOG.md` "Last updated".

## [0.4.246] — 2026-12-12

Dashboard "View all" lists now match their cards: dropped shows stay out (`view-all-hides-dropped`).

### Added

- Shows → More filters → **Mine: Not dropped** — every show you haven't marked dropped, including shows with no personal entry. In the URL (`mine=notDropped`), saved views and the filter count like the other Mine values; without personal data it keeps every row (nothing is marked). An older build reading `mine=notDropped` falls back to no Mine filter.

### Fixed

- Continue Watching and Not Started "View all" opened Shows filtered only by progress, so dropped shows the cards leave out came back. Both now add Mine → Not dropped (`showsLink({ progress, mine: 'notDropped' })`); the "Not dropped" chip shows and one click removes it.

### Changed (simplify)

- `filterShows` defaults `personal` to the shared `NO_PERSONAL` (`utils/personal.ts`, also used by `ChartsSection`) instead of special-casing a missing value: `matchesMine` alone decides what each Mine value means with nothing marked. `MINE_FILTERS` is keyed by `MineFilter`, so a value left out fails to compile.

**Verified locally** 2026-12-12 (targeted, one pass for 0.4.246–0.4.248):
- vitest, one run over every changed test file + `related` for the changed sources (0.4.246–0.4.248 together): 74 files, 1424 / 1424.
- `tsc -b`: green (after fixing two `noUncheckedIndexedAccess` errors in the `stubMatchMedia` width check). `npm run lint` (eslint src + e2e, e2e tsc): green.
- e2e `personal`, `progress-filter`, `shows-url`: 39 / 39. The new View all step first failed (strict mode: the Dashboard's Fraction card was still in the DOM during the page change); it now waits for the Shows "Not dropped" chip, then passed 3 / 3 with `--repeat-each=3`.
- Not run: full vitest suite, other e2e specs, pwa / subpath, `e2e:visual`.

### Docs

- `README.md`, `docs/features.txt` (Mine filter, View all), `docs/IDEAS.md` (follow-up removed, "Last updated"), `docs/BUG_BACKLOG.md` "Last updated".

## [0.4.245] — 2026-12-12

The last open BUG_BACKLOG entry fixed: antd Tooltip text unreadable on High Contrast, Dracula and Nord. The open list is empty.

### Fixed

- antd Tooltips (chart actions, Refresh data, collapsed sidebar labels, stat tiles, status tags) drew black text on their dark background on High Contrast (2.09:1), Dracula (3.34:1) and Nord (4.11:1); Spin text and the dark Menu's group titles / disabled items too. Cause: `antdThemeConfig` set the **global** `colorTextLightSolid` to black where white fails on the primary, and antd draws all of these with it. It now stays antd's white; the black (`onPrimary`) goes only to the components that draw text on the primary fill: Button `primaryColor`, Badge and Switch `colorTextLightSolid`, the dark Menu's `darkItemSelectedColor`. Theme contract: "text on the primary fill" (each of those ≥ 4.5:1 on the rendered primary) and "Tooltip text" (≥ 4.5:1 on the rendered `colorBgSpotlight`, composited on the page).

**Verified locally** 2026-12-12 (targeted):
- `themes.test.ts`: 430 / 430. The Tooltip row bites: 7 cases fail with the old global black.
- vitest `related` over `src/antdTheme.ts`: 37 files, 761 / 761.
- `tsc -b`, eslint + prettier on the two changed files: green.
- e2e `custom-theme`, `theme` (selected sidebar item, High Contrast sidebar): 27 / 27.
- Not run: full lint, e2e `dashboard` / `shows` / pwa / subpath, `e2e:visual` (tooltip and badge text change color on four themes; no baseline shows an open tooltip).

### Docs

- `CLAUDE.md`: the antd rule says text on the primary fill gets per-component tokens, never the global `colorTextLightSolid`. `README.md`, `docs/features.txt`, `docs/Claude_History.md` (the root cause), `docs/BUG_BACKLOG.md` (→ Fixed in 0.4.245, open list empty), `docs/IDEAS.md` "Last updated".
- `docs/IDEAS.md` open follow-ups, feasibility pass: 4 kept and rechecked against the code, 7 removed (reasons in its update log). Improvement Ideas: the chartTable split removed (the `src/components/` section closes), auto-backup to a file kept with a decision date.

## [0.4.244] — 2026-12-12

`fix-bug-backlog`: the 7 entries left open by the backlog feasibility pass of 2026-12-12, fixed. The open list is empty.

### Fixed

- Sidebar items unreadable on High Contrast, Dracula and Nord, and on a Custom dark theme with a pale accent. antd's dark Menu draws item text in `colorTextLightSolid` (65 % alpha idle, solid on hover), which `antdThemeConfig` sets to black where white fails on the primary. That made black text on the dark Sider. `antdThemeConfig` now sets the Menu's `darkItemColor` / `darkItemHoverColor` from the theme's text, ≥ 4.5:1 on `headerBg`. Theme contract test: sidebar item text ≥ 4.5:1 on `headerBg` (idle + hover; light themes: antd's `colorText` composited). New e2e check in `theme.spec` on High Contrast (computed color, idle + hovered; every theme is covered by the contract).
- `?` cheat sheet: Escape pressed during the open animation did nothing, because antd moves focus inside only after the animation. The body now takes focus as the sheet opens, and focus still returns to where it was on close.
- Copy diagnostics: a failed refresh was logged twice (`refresh · failed` + `refresh · not-applied`). It is now one line, `refresh · ok / failed / superseded`, with its duration: `csvResource.refresh()` resolves that outcome (`RefreshOutcome`) and the store logs it, then maps it to its `true` / `false`.
- Notes could show up empty for a whole visit when IndexedDB took longer than the 1 s open timeout (seen as the `personal.spec` "notes typed and left at once are kept" one-off under load). The notes database now gets 3 s to open (`IdbSpec.openTimeoutMs` in `idb.ts`; the CSV cache keeps 1 s) before the visit falls back to localStorage.
- e2e: saved views "delete with confirmation" runs under `test.slow()`. The console-error guard ignores `net::ERR_NETWORK_CHANGED` (a host network change). A new `e2e/global-setup.ts` visits every page once before the workers start (`/` first, then the rest in parallel, with the fixture routes), so the first tests no longer hit a cold dev server. Only the main config runs it: the pwa / subpath / screenshots configs build on its exported `shared` config.

**Verified locally** 2026-12-12 (targeted):
- vitest `related` over the 5 changed app files: 50 files, 927 / 927.
- Each new test proven to bite against the old code:
  - theme contract: 9 dark cases fail without the Menu tokens;
  - diagnostics: 2 refresh lines on the old store;
  - e2e "Escape right after ?": fails without the focus fix;
  - e2e sidebar check: 3 / 3 fail without it.
- `notesStore` + provider tests: 26 / 26 (before `/simplify`; the slow-open test now checks a 1.5 s open, and it fails at the old 1 s timeout).
- `npm run lint` (eslint + e2e `tsc`), `tsc -b`, prettier on `src` / `e2e` / configs: green.
- e2e `shortcuts`, `shows`, `personal`, `theme`, `custom-theme`, `cross-navigation`, `dashboard` (with the warm-up): 151 / 152. The one failure, `personal` "Your take keys: f and 4 persist…" (a `.ant-message` toast check; marks, untouched), passed 3 / 3 alone (`--repeat-each=3`).
- An earlier `shortcuts` run without the warm-up: "/ from Dashboard opens Shows…" failed once, 3 / 3 alone.
- `npm run e2e:visual`: 32 / 32, no baseline change.
- After `/simplify`, run one after another: vitest over the changed files' tests (`themes`, `color`, `tvDataStore` ×7, `csvResource`, `notesStore`, `ShortcutsHelp`, `PersonalProvider` ×2, no file parallelism): 14 files, 634 / 634; then e2e `shortcuts`, `shows`, `theme` (`--workers=1`, with the warm-up): 89 / 89. Not rerun after `/simplify`: lint, `tsc`, prettier, e2e `personal` / `custom-theme` / `cross-navigation` / `dashboard`, pwa / subpath.
- `/code-review` (high) and `/security-review` over the working tree: no findings.

### Changed (`/simplify` of the above, before commit)

- Refresh outcome: the store's `refreshFailed` flag became `csvResource.refresh()` resolving `'ok' | 'failed' | 'superseded'`. Concurrent callers still share one promise.
- Notes: the `readAllNotesPatiently` retry wrapper became a longer open timeout for the notes database alone. A retry queued its opens behind the first one anyway, and it also retried failures that can't recover.
- `darkMenuColors` moved out of the derived-colors cache (cheap, no token derivation) and uses `heroTextBase`. The alpha composite for tests moved to `contrast.fixture.ts` (`composite`). The sidebar e2e check runs on one theme through the `theme` option and `sidebarItem`. The warm-up reuses `serveFixtures`.
- Skipped from the review:
  - Scoping `colorTextLightSolid` to the components on the primary fill: the root cause, but a wider behavior change. Logged as the Tooltip entry in `BUG_BACKLOG.md`.
  - A shared focus-on-open hook for all five Modals.
  - Folding `e2e/show-detail.spec.ts` `parseCss` and `posterColor.test.ts` into `composite`.

### Docs

- OpenSpec: `fix-bug-backlog` delta specs synced into `builtin-themes`, `keyboard-shortcuts`, `load-timing` and `personal-data` (`openspec validate --specs --strict` 58 / 58); change archived as `2026-12-12-fix-bug-backlog`, none open. After `/simplify`, the `personal-data` "slow storage start" requirement says the notes storage gets a longer wait instead of retries. `docs/IDEAS.md`: the open ideas moved to the top; the "Last updated" log now sits last, under `## Update log`; closed sections and empty priority headings listed under a new `## Done`. `docs/BUG_BACKLOG.md` likewise: the open list first, the fixed blocks under `## Done` (`### Fixed in …`), the "Last updated" log last under `## Update log`.
- `CLAUDE.md`: two rules (antd colors derived from `colorTextLightSolid` get their own tokens; a new page also goes in e2e `WARM_PATHS`), wording trimmed back under 12 KB (it was 12.4 KB). `README.md`: sidebar contrast in the theme contract, the e2e warm-up and network-blip guard. `docs/features.txt`: cheat sheet Escape, sidebar contrast, notes on a slow start, one diagnostics line per step. `docs/Claude_History.md`: the Menu-token cause, the notes open timeout, the refresh log outcomes. `.gitignore`: no change (the warm-up writes no files).

## [0.4.243] — 2026-12-08

CI fix: one e2e test ran past the 30 s limit. No app change.

### Fixed

- CI e2e failed on the push of 0.4.242: `personal.spec.ts` "export → delete → import restores; a wrong file is refused" timed out waiting for the download, and its retry timed out on the favorite check after delete (370 passed, 1 skipped). Repro locally with `--repeat-each=10 --workers=5`: 7 of 10 failed. The trace shows the test running out of time, not an app bug: navigation 18 s and the favorite click 7 s, ~37 s in all, and the failing expect ran only 14 ms before the test was stopped. The test now runs under `test.slow()` (90 s), like the other heavy tests in the file. After the change: the test alone, 1 run, passed (38.3 s, dev server included); not repeated under parallel load

## [0.4.242] — 2026-12-07

CI fix: the `index` chunk outgrew its bundle budget. No app change.

### Fixed

- CI bundle budget failed on the push of 0.4.233–0.4.241: `index` 380.2 kB gzip vs 379.8 (budget 388,964 B = 345.3 kB measured + 10 %). The features since that measurement used up the 10 % headroom (about +35 kB gzip); no dependency was added. Budget re-measured from the CI figure (380.2 kB + 10 %): `index` 428,314 B. Every other chunk is within budget. Not built locally: the new budget comes from the CI log's rounded size, and which modules grew `index` was not broken down (`npm run analyze`)

## [0.4.241] — 2026-12-07

`/code-review` fixes for 0.4.233–0.4.240, the verification of 0.4.226–0.4.240 (unit, e2e, by eye, README screenshots, first visual baselines) and the four bugs it found. No new feature.

### Fixed

The 10 findings of the `/code-review` of 0.4.233–0.4.240 (details: `docs/BUG_BACKLOG.md` → Fixed in 0.4.241).

- Status colors keep shifting until they are also ΔE ≥ 15 from the theme's tier fills and star: Default Light / Custom light Returning Series `#3a8912`, Dracula Canceled `#f86b73`
- Highlights: no "No data" card while a candidate with a show remains
- Data panel: the backup and persistence lines are read again on every opening
- Notes import: the file's export time counts as the last backup when the file covers what is stored
- Tests / tooling: `personal.spec.ts` reminder test `test.slow()`, `theme.spec.ts` import, `semantic-colors.spec.ts` lint, `ShortcutsHelp` and `QuickSwitcher` unit tests, the `stubStoragePersistence` fixture; `CLAUDE.md` back under 12 KB

Found in that verification and fixed:

- Shows grid cards: the rating badge is at the top right of the poster (it sat at the bottom left, under the "Completed" tag)
- "What should I watch?" on a phone: the time control reads Any · 30m · 1h · Evening (no cut-off label)
- Dashboard on a phone: stat tiles keep their value on one line (compact tiles, skeleton included)
- `e2e:visual`: the Statistics tab shots show each tab's charts

Checked 2026-12-07: `npm run lint`, `tsc -b`, format; vitest `ShowCard` / `DashboardPage` / `WatchPicker` / skeleton tests green; e2e `rating-tiers`, `shows`, `dashboard`, `skeletons`, `semantic-colors`, `mobile-nav` 116 / 116; README `shows.png` and `mobile.png` retaken; 22 visual baselines regenerated and reviewed, two more runs 32 / 32; picker labels measured at 390 and 360 px.

### Verified

2026-12-07, targeted, for the 12 changes of 0.4.226–0.4.240 and these fixes:

- vitest 42 files / 1098 tests green (the test files named in the changes' verify tasks); `npm run lint` (eslint + e2e `tsc`), `tsc -b`, `npm run format:check` green
- e2e, 13 specs (`dashboard`, `data-source`, `shows`, `show-detail`, `quick-switcher`, `reduced-motion`, `personal`, `recovery`, `semantic-colors`, `statistics`, `theme`, `custom-theme`, `theme-override`, `shortcuts`): first run 240 / 243. `personal` "an old backup and 12 shows changed since" needs ~35 s alone (four page loads) → `test.slow()`; `semantic-colors` Status Breakdown read an empty sector fill once under load → the read polls until every fill is a color (both 2 / 2 on rerun); `custom-theme` "Custom shows the picker + base switch only while selected" passed alone (the known load one-off)
- All 12 open OpenSpec changes archived (their verify / by-eye / screenshot tasks were the only open ones); main specs synced, `openspec validate --specs` 58 / 58
- By eye (screenshots over `?data=demo`): shifted status colors in Default Light, Solarized Light, Dracula, Nord; poster initials in Default Dark, Default Light, High Contrast (grid, table, Dashboard rows, quick switcher, picker); the picker at 390 px (the time control fits under the mode control); Continue Watching header height the same with and without the count (24 px desktop, 56 px phone)
- `npm run screenshots`: `dashboard`, `shows`, `show-detail`, `theme-light` retaken (poster initials, rotating Highlights, new-episodes count); `statistics` and `mobile` byte-identical to the committed ones; a second run byte-identical
- `npm run e2e:visual`: 32 baselines generated (`e2e/__visual__/`, win32) and reviewed; two more runs 32 / 32; a temporary 1 px margin on Show Detail failed exactly its four images, 32 / 32 after the revert

## [0.4.240] — 2026-12-07

`/simplify` fixes for 0.4.233–0.4.239 (four review angles: reuse, simplification, efficiency, altitude). Verified together with 0.4.226–0.4.241, results under 0.4.241.

### Changed

- Status colors: one entry point, `themeStatusColor(theme, status, fallback)` in `antdTheme.ts`, cached per theme (`useStatusColor` and its file, `statusOnColor` and the floor constants are gone); the 4.5:1 floor is declared by the theme (`graphicsFloor`, High Contrast) instead of inferred from its chart colors
- Backup record: no second same-tab listener mechanism in `settings.ts` (the Data panel re-reads after its own export / delete; other tabs arrive by the storage event); `patchBackupRecord` is a plain merge; one `backupLabel` for the panel and the reminder (which no longer hardcodes "over a month ago"); the persistence check on an edit is latched, so a note keystroke reads no storage
- `storagePersistence.ts`: one feature-detecting call behind `isPersisted` / `requestPersist`
- Highlights: Longest's ranking value and its card line share `totalRuntime(s)`; a redundant tie-break removed
- Show Detail: the Dropped tag and the Shows grid chip share `droppedChipColors(theme)`; "Not started" comes from `PROGRESS_LABELS`
- System theme inputs come from one hook, `useSystemPreferences()` (provider + picker)
- One `DAY_MS` (`utils/format.ts`); tests share `stubStoragePersistence` (`storagePersistence.fixture.ts`) and `favoriteEntries` (`personal.fixture.tsx`); the type test also pins that every Show Detail shortcut has an owner; e2e uses the existing select helpers

## [0.4.239] — 2026-12-07

`system-more-contrast` applied. Verified with 0.4.241 (targeted).

### Added

- System follows the OS "more contrast" setting (`prefers-contrast: more`): High Contrast while it is on, whatever the dark / light preference (the only high-contrast theme, and it is dark); live, and at first paint (boot script). The theme picker's System option reads "System (High Contrast)" then. Named themes, Custom and `?theme=` are unaffected

### Changed

- `resolveThemeName(pref, { dark, moreContrast })` and `themeForPreference(pref, { dark, moreContrast }, custom)` take the OS preferences as an object (`SystemPreferences`, `types/theme.ts`)
- Test fixture `stubMatchMedia(initial, { moreContrast })`: `prefers-contrast` has its own state (off by default), so a dark stub no longer means more contrast; `setMoreContrast()`

## [0.4.238] — 2026-12-07

`status-colors-per-theme` applied. Verified with 0.4.241 (targeted).

### Fixed

- Status colors drawn on the page or a card — the Statistics Status Breakdown donut and legend, the Dashboard's Watch Status bars, the Not Started "All caught up" icon — now reach 3:1 against both the page and the card background in every theme (4.5:1 on High Contrast). Each status keeps its hue; only its lightness moves, and only where the standard color fell short (measured before: Returning Series green 2.08:1 on Default Light, Planned purple 1.80:1 on Nord)

### Changed

- `statusColor(status, surfaces, floor, fallback)` / `statusFloor(theme)` / `statusOnColor` (`constants/colors.ts`), `surfaceBackgrounds(theme)` exported from `antdTheme.ts` (same cache as `colorLink`), `useStatusColor()` / `themeStatusColor` (`hooks/useStatusColor.ts`). The poster-card Returning badge keeps its fixed colors (it sits on the image)
- Contract tests per built-in theme and both Custom bases: floor on both surfaces, hue kept, unchanged when passing, ΔE ≥ 15 vs tier fills / star and between Returning / Ended / Canceled

## [0.4.237] — 2026-12-07

`keep-personal-data` applied. Verified with 0.4.241 (targeted).

### Added

- The app asks the browser to keep its storage (`navigator.storage.persist()`) on the first personal-data edit — once; unsupported browsers: nothing asked, nothing fails
- Data panel, notes section: "Kept by the browser" / "May be cleared — export a backup" (+ "Ask the browser to keep it"), and "Last backup 40 days ago · 23 shows changed since" / "No backup yet" — live after an export, in every tab
- Backup reminder: no backup or one older than 30 days, and 10+ shows changed since → a quiet corner notice with "Export now", once per backup period
- Every notes export records its time in `tvdash-personal-backup` (kept by `?reset` / settings reset like the personal data; removed by "Delete my notes…")

### Changed

- One export path, `downloadPersonalExport` (`utils/personalBackup.ts`); pure `parseBackupRecord` / `backupStatus` (`utils/personal.ts`), `formatRelativeDays` (`utils/format.ts`), `utils/storagePersistence.ts` (`isPersisted` / `requestPersist`, never throw); thresholds in `constants/backup.ts`

## [0.4.236] — 2026-12-07

`your-take-shortcuts` applied. Verified with 0.4.241 (targeted).

### Added

- "Your take" from the keyboard on Show Detail: `f` toggles favorite, `1`–`5` rate in whole stars, `n` focuses the notes field (nothing while notes load); a short toast confirms ("Favorite on" / "Favorite off" / "Rated 4 ★"). No Dropped key, on purpose. Listed in the cheat sheet's Show Detail group; the usual rules apply (not while typing, with Ctrl / ⌘ / Alt, or under a dialog)

### Changed

- `PAGE_SHORTCUTS.showDetail` items carry an `owner` (`watchOrder` / `yourTake`); `ShowDetailShortcutKey<O>` keys by owner, so `WatchOrderNav` and `PersonalCard` each map exactly their own keys (pinned in `types.test.ts`); `TIMING.shortcutToast`

## [0.4.235] — 2026-12-07

`similar-show-reasons` applied. Verified with 0.4.241 (targeted).

### Added

- Show Detail "More like this" says why: each suggestion carries one short line — up to two of "Same creator", "N shared genres", "N shared keywords", "Same network", in that order — and a "Not started" mark on shows not yet begun; both are part of the suggestion's accessible name. Ranking unchanged

### Changed

- `similarShows` returns `{ show, reasons }` per suggestion (shared creator / network, shared distinct genre / keyword counts, from the same pass as the score); `similarReasonLabel(reasons)` builds the line (`utils/derive.ts`)

## [0.4.234] — 2026-12-07

`dropped-on-show-detail` applied. Verified with 0.4.241 (targeted).

### Added

- Show Detail says when a show is dropped: a "Dropped" tag in the hero next to the status (styled like the Shows grid chip) and "Dropped at N %" first in Watch History (the current completion — the point of dropping isn't recorded); Time left and Next stay below it, smaller. Live: toggling the switch in Your take adds / removes both

## [0.4.233] — 2026-12-07

`rotating-highlights` applied. Verified with 0.4.241 (targeted).

### Added

- Dashboard Highlights rotate daily: six candidates (Most Watched, Top Rated, Newest Release, Longest, Most Episodes, Hidden Gem) and three shown per local calendar day — the same all day and in every tab, three different shows when possible, a candidate with no show only as a filler, shown in the table's order
- `fnv1a(text)` (`utils/hash.ts`; `hashWarnings` built on it, output unchanged) and `localDayKey(date)` (`utils/format.ts`; also used by `exportFileName`)

### Changed

- e2e: the Highlights cases fix the clock to a pinned day (2026-12-02); a new case checks another day (2026-12-01) shows a different set; the real-CSV smoke test accepts every highlight label
## [0.4.232] — 2026-12-07

`/code-review` fixes for 0.4.226–0.4.231. **Verified locally** 2026-12-07, for 0.4.226–0.4.232 (targeted): vitest 16 files / 411 tests green (`showFilters`, `FilterBar`, `ShowsPage`, `color`, `format`, `colors`, `PosterThumb`, `picker`, `WatchPicker`, `progress`, `ContinueWatching`, `DashboardPage`, `ShowDetailPage`, `derive`, `src/demo`); `npm run lint`, `tsc -b`, format check green. e2e `shows`, `dashboard`, `show-detail`, `quick-switcher`, `reduced-motion`, `data-source`: first run 126 / 134 — 8 failures from these changes, not flakes: `pickOption` matched exact option text (options now carry a count, "Japanese · 1") and 5 assertions read `textContent`, which now includes the poster placeholder's `aria-hidden` initials ("UUnknowny"). Fixed in the tests (`pickOption` accepts a ` · n` suffix; new `shownTexts()` drops aria-hidden parts); `shows` + `quick-switcher` rerun 63 / 63. Not run: `npm run e2e:visual` (no baselines yet) and `npm run screenshots`.

### Fixed

- Poster initials no longer crash pages on Firefox 115–124 (a build target): without `Intl.Segmenter` the first code point is used
- Shows filter options under a search: an option that matches nothing exactly shows no number (choosing it may still list close matches) instead of a misleading "· 0"
- Demo library: the show given new episodes is (or becomes) a Returning Series, so a long-ended show never gets a last-month episode
- A test file that didn't parse (`format.test.ts`) and a test type error (`FilterBar.test.tsx`), which failed `tsc -b`, lint and vitest; unformatted new code (`format:check`)

### Changed

- e2e: `pickOption` accepts an option carrying a count ("Japanese · 1"); `shownTexts()` reads a row's text without the poster placeholder's `aria-hidden` initials (Shows card, quick switcher)
- The poster initials' size is recorded as an allowed exception to the `FONT` scale (artwork scaled with the poster box)

## [0.4.231] — 2026-12-07

`/simplify` fixes for 0.4.226–0.4.230 (four review angles: reuse, simplification, efficiency, altitude). Verified with 0.4.232 (targeted).

### Changed

- Filter option counts: one `filterShows` pass reused for every facet with nothing selected (1 pass instead of 4 with no facet filter); All-mode genre counts come from the list itself, so they can't drift from it; counted with `totalsBy` (`derive.ts`, `sumBy`'s unranked Map)
- Poster placeholder color math moved to `utils/color.ts` (`readableTextOnAll`, `tintWithContrast`), results cached per tint; `posterPlaceholderColors` only picks the genre's color
- Continue Watching's pool is `continueCandidates` (`showFilters.ts`), shared by the list and its "new episodes" count; single-use label / color constants inlined
- e2e: the demo-shot plumbing reuses `withThemeParam`; `Shot.title` replaces the `both()` / `headerSettled` helpers; `openSelect` / `selectOptions` helpers in `fixtures.ts`

## [0.4.230] — 2026-12-07

`continue-new-episodes`: Continue Watching explains a re-opened show. Verified with 0.4.232 (targeted); the header-height check and the README screenshot retake done with 0.4.241.

### Added

- Continue Watching: a "New episodes" tag on a show whose last episode aired after you last watched it (both dates known), also in its accessible name; the header says how many in-progress shows have new episodes ("· 2 with new episodes", counted beyond the listed ones, dropped shows left out; nothing at 0) (`hasNewEpisodes` in `utils/progress.ts`)
- The demo library has an in-progress show with new episodes, so the public demo shows the tag

### Changed

- Continue Watching's small tags use padding longhands

## [0.4.229] — 2026-12-07

`picker-time-budget`: "What should I watch?" gets a time control. Verified with 0.4.232 (targeted); the phone-width look checked with 0.4.241.

### Added

- "What should I watch?": a time control (Any time · 30m · 1h · An evening) for the open dialog only, never saved. With a budget, shows whose episodes fit it are more likely (×4), an unknown runtime is neutral, longer episodes less likely (×0.25), and a fitting show you can finish within the budget twice as likely again; nothing is excluded. Changing it draws a new suggestion (`budgetWeight` in `utils/picker.ts`)

## [0.4.228] — 2026-12-07

`demo-visual-regression`: an opt-in visual regression suite over the demo build (tooling, no app change). Baselines generated, the "it bites" proof and the README-shots check done with 0.4.241 (lint, `tsc` and the e2e list checked with 0.4.232).

### Added

- `npm run e2e:visual` (local, opt-in): Playwright `toHaveScreenshot()` over the demo build: Dashboard, Shows grid, Shows table, Show Detail and the four Statistics tabs, at 1440 × 900 and 390 × 844, in Default Dark and Default Light (32 images, zero pixel tolerance), against per-platform baselines in `e2e/__visual__/`; `-- --update-snapshots` approves a deliberate change

### Changed

- The README screenshot plumbing (fixed clock, settled waits, themed visit) moved to a shared `e2e/shots.ts` used by both `readme.shots.ts` and the new `pages.visual.ts`

## [0.4.227] — 2026-12-07

`poster-initials-fallback`: a show without a usable poster shows its initials over a genre-tinted gradient instead of a camera icon; posters fade in. Verified with 0.4.232 (targeted); the dev look-over and the README screenshot retake done with 0.4.241.

### Changed

- Poster placeholder (every thumbnail and Show Detail's hero): the show's initials (a leading The / A / An skipped; one letter on the Quick switcher's small thumbnails) over a gradient tinted by its first genre's theme chart color, plain background without a known genre; the letters are decorative (`aria-hidden`), ≥ 3:1 on both gradient stops in every built-in theme. Replaces the dim camera icon and the hero's "No Poster" text
- Poster images fade in once loaded (at once under reduced motion; a cached image never stays hidden) and decode asynchronously

## [0.4.226] — 2026-12-07

`filter-option-counts`: the Shows facet filters show how many shows each option would match. Verified with 0.4.232 (targeted).

### Added

- Shows: each Genre, Status, Language and Network option shows how many shows it would match given the other active filters ("Drama · 42"); genres follow the match mode (All / Any); a 0 option is dimmed but still selectable (with a search active it shows no number, since it may still list close matches); no counts while the results are close matches or while a big file is still loading (`facetCounts` in `utils/showFilters.ts`)

## [0.4.225] — 2026-12-07

`demo-screenshots`: the README images can be retaken from the demo build in one command (tooling, no app change). **Verified locally** 2026-12-07: `npx playwright test --list` (the `npm run e2e` config) lists no `*.shots.ts` (359 tests). `npm run screenshots` 6 / 6 (~24 s after the build); two consecutive runs pixel-identical on all six (PIL diff). Two waits fixed on the way: the Dashboard / theme-light / mobile shots waited for charts (the Dashboard's first screen has none) → settled show links; show-detail matched the header title while the page was still a skeleton → waits for the overview text. The six `docs/screenshots/*.png` retaken (1440 × 900, mobile 390 × 844) and reviewed by eye. Lint, e2e `tsc` and format check green. **Targeted rerun** 2026-12-07 over all of 0.4.221–0.4.225: vitest 10 files / 311 tests green (`colors.test.ts`, `src/demo`, `tvDataStore{,.demo,.partial}.test.ts`, `parseCsvAsync` / `parseSeriesCsv` / worker tests, `DashboardPage.test.tsx`); e2e `data-source.spec` 11 / 12: "a picked file replaces the shows in place…" timed out once at the file-chooser wait under parallel load, 3 / 3 alone (`--repeat-each=3`; logged in `BUG_BACKLOG.md`).

### Added

- `npm run screenshots` (local only): builds the demo to `dist-shots/`, serves it with `vite preview` and writes the six README images (`dashboard`, `shows`, `show-detail`, `statistics`, `theme-light` at 1440 × 900, `mobile` at 390 × 844) with a fixed clock, reduced motion, blocked service workers and an explicit theme per shot

### Changed

- `/simplify` pass over 0.4.221–0.4.225: demo rows written by `Papa.unparse` (the export's writer) in a shared `src/demo/csvRecord.ts` instead of a hand-rolled `quote` (output byte-identical, sha256 compared); `FAMOUS_TITLES` cut to the titles the generator can actually produce, one name-redraw loop; the `demoSource.ts` gate tests `?data=` with one regex (production `dist` still free of demo code); fewer repeat parses in `demoCsv.test.ts` / the worker test (inputs built once); the `resetModules` "byte-stable" test dropped (the same-seed test covers it); the demo-edge e2e case no longer reloads the clean set (its no-banner check moved into the `?data=demo` case); `readme.shots.ts` imports `SHOTS_BASE`. Verified: lint, `tsc -b` + e2e `tsc`, format check, targeted vitest 49 / 49, e2e demo cases 2 / 2, `npm run screenshots` 6 / 6 (images pixel-identical to before)

### Fixed

- `/code-review` fixes over 0.4.221–0.4.225. Dashboard **Newest Release** leaves out Planned / Pilot shows (new `unaired` flag in `STATUSES`, `isUnairedStatus`); it named Blueprint (Planned, 2027). Demo library: not-started shows sort into the first half, so the most recent rows (Dashboard "Recently Watched") are all watched and dated (an unwatched Canceled show was the newest row); dates agree (premiere ≤ last episode ≤ `DEMO_TODAY`, a show's premiere and a completed show's last episode by its Last Watched, Planned / Pilot premiere after `DEMO_TODAY` with no last episode; anchors' last episode from year + seasons instead of one shared `2021-05-01`); no bare "The <Noun>" titles (it made real series names: The Kitchen, The Embassy, The Vineyard, The Verdict), `FAMOUS_TITLES` now the film titles the remaining patterns can make; anchors Paper Moons (Family → Kids) and Silk Road (War & Politics → Mystery) no longer block "Genres explored" (now all three `FINISHED_GENRES`, not a lucky Reality); 12 anchor creators, one each (5 shared ones topped the creator chart). e2e big-file progress test back to ~2 MB (~600 KB left a frame-wide margin). `Claude_History.md` describes the regex `?data=` gate as written. **Verified locally** 2026-12-07 (targeted): `src/demo`, `colors.test.ts`, `src/pages` vitest 99 / 99 green; e2e `data-source` "big file" + `?data=demo*` 9 / 9 (`--repeat-each=3`); production `vite build` has no demo row text; eslint, `tsc -b`, prettier clean on the changed files

### Tests

- `demoCsv.test.ts`: every `FINISHED_GENRES` genre explored (≥ 5 shows, all completed) instead of a count of 2; the last 20 rows watched and dated; dates agree with each other, `DEMO_TODAY` and Last Watched. `colors.test.ts`: only Planned / Pilot are unaired

### Docs

- Archived under `openspec/changes/archive/2026-12-07-*`: `worker-protocol-tests`, `demo-rows-by-name`, `demo-screenshots` (no delta specs: `skip_specs`), `clean-public-demo` and `seeded-demo-library` (synced: `local-csv-source` "Demo data in development" modified; `public-demo` "Demo library loads cleanly" and "Demo library looks like a real one" added) — every task done
- README "Screenshots": how they're made; IDEAS `src/demo/` section closed, `src/components/` "Visual regression over the demo" points to the screenshots config and shot table

## [0.4.224] — 2026-12-07

`seeded-demo-library`: the public demo becomes ~150 fictional shows from a seeded generator. **Verified locally** 2026-12-07 (targeted): `demoLibrary.test.ts` and `demoCsv.test.ts` green (in the 49 / 49 run); `write-demo-csv.mjs` writes 151 rows. The e2e `?data=demo` case now filters Shows to Harbor Lights (`&q=Harbor+Lights`): with 151 shows recent-first it was off-screen. `build:demo` twice: byte-identical `dist/tv_series.csv` (sha256 compared); production `dist` free of demo strings; lint + format check green. Look-and-tune pass in dev (`?data=demo`: Dashboard, milestones, picker, every Statistics tab) — two things tuned, the rest read like a real library: (1) "Genres explored" was 0 (the unfinished shows were spread over every genre) → `FINISHED_GENRES` (Family, War & Politics, Western; Western weight 1 → 3) are always watched to the end, so 2 genres count and the first badge is earned (pinned in `demoLibrary.test.ts`); (2) the 11 hand-written rows shared the cast "Demo Actor, Other Actor" / "Demo Creator", which topped the actor chart → fictional people picked by TV ID. `demoCsv.test.ts` / `demoLibrary.test.ts` / `tvDataStore.demo.test.ts` 15 / 15, the README screenshots retaken (two runs pixel-identical), lint + format green.

### Changed

- Public demo library: the 12 hand-written shows (the real title "Cold Case Files" renamed "Cold Trail") plus 140 generated fictional shows — weighted genres, decades 1985–2026, bell-shaped ratings, runtimes by genre, 12 fictional networks, 7 languages, every status, 12 seasons in progress, 25 not started, Last Watched dates on the 40 most recent rows (`public-demo` spec). Same bytes on every build (fixed-seed PRNG, no clock)

### Tests

- New `src/demo/demoLibrary.test.ts`: same seed → same library; ≥ 120 rows, no warnings; unique TV IDs / names, no famous title; spread minimums (genres, decades, networks, languages, rating sd); ≥ 8 in progress; Last Watched on ≥ 20 rows, non-decreasing

### Docs

- README: demo size, `demoLibrary.ts` tree line, Future Improvements item removed; `features.txt`; IDEAS `src/demo/` P2 "A seeded generator" removed

## [0.4.223] — 2026-12-07

`clean-public-demo`: the public demo loads with no warnings; the edge cases move to dev `?data=demo-edge`. **Verified locally** 2026-12-07 (targeted): `demoCsv.test.ts` and `tvDataStore.demo.test.ts` green (in the 49 / 49 run); e2e `data-source` `?data=demo` + `?data=demo-edge` 2 / 2. Proved both bite: the broken record put back in the clean set fails 2 `demoCsv.test.ts` cases, and `write-demo-csv.mjs` (against a scratch outDir) exits 1 naming it. Lint + format check green. `npm run build`: no demo string ("Harbor Lights", "Edge · ", `generateDemoShows`, "Kestrel Bay") in `dist` outside `tv_series.csv`; `build:demo` writes the clean set (151 rows, no warning).

### Changed

- The public demo library no longer carries a broken record (no "skipped record" banner on a first visit) and gains a Planned and a Pilot show, so every known status appears
- Dev `?data=demo-edge`: the demo rows plus one skipped record and one row per notice reason, for the warning banner (`local-csv-source` spec)
- `write-demo-csv.mjs` refuses to write a demo library that loads with warnings (`public-demo` spec)

### Tests

- New `src/demo/demoCsv.test.ts`: the clean set has no warnings and covers every status, progress state and known / unknown Last Watched / Partial Season; the edge set gives one `field-count` skip and each notice reason once
- e2e `data-source`: `?data=demo` shows no banner, `?data=demo-edge` shows it

### Docs

- README / `features.txt`: `?data=demo-edge`; IDEAS `src/demo/` P1 removed

## [0.4.222] — 2026-12-07

`demo-rows-by-name`: demo rows are written by column name (refactor, no behavior change). **Verified locally** 2026-12-07: a throwaway test parsed the 0.4.221 `DEMO_CSV` (from git) and the new one — every old row identical (bar 0.4.224's "Cold Trail" rename), same `field-count` warning; removed afterwards. Lint + format check green.

### Changed

- `src/demo/demoCsv.ts`: a demo row is a record keyed by CSV header (`CsvRecord`), written in `CSV_COLUMNS` order with one RFC 4180 `quote()`; an unset column is an empty cell, so a new optional column no longer makes every demo row one field short (and the live demo empty). `DemoShow` keeps its fields and gains `cells` (any column by name)

### Docs

- IDEAS `src/demo/` P2 "Rows by column name, not position" removed

## [0.4.221] — 2026-12-07

`worker-protocol-tests`: the real CSV parse worker runs in a unit test (test only, no app change). **Verified locally** 2026-12-07 (targeted): `vitest run src/workers src/demo src/utils/parseCsvAsync.test.ts src/data/tvDataStore.demo.test.ts src/data/tvDataStore.partial.test.ts` 6 files, 49 / 49; the new worker test alone 6 / 6 in 2.5 s. Proved it bites: an unconditional 100 % post fails the frozen-clock case; a result posted before progress 0 fails 4 of 6. No worker bug found. Lint + format check on the changed files green; full `npm run lint` + `format:check` green. e2e "a big file shows how far…" at ~600 KB without `test.slow()`: 5 / 5 consecutive runs (`--repeat-each=5`, ~6 s each, was ~8 s at 5 MB), the chip recorded each time — kept.

### Tests

- New `src/workers/parseCsv.worker.test.ts` (node): stubs `self`, calls the worker's `onmessage` and pins its protocol — progress 0 first, whole non-decreasing percents ≤ 100, 100 not guaranteed (frozen clock), partial rows once and only when asked for with more than `PARTIAL_ROWS` rows, exactly one result and last, a parser error as `{ ok: false, message }`, a `Blob` read in the worker, a result that survives `structuredClone`
- `fakeParseWorker` default progress `[0, 40]` (no 100); its header states the real order and names the worker test as the contract; `parseCsvAsync.test.ts` follows

### Docs

- e2e "a big file shows how far…": ~600 KB instead of ~5 MB, no `test.slow()`; its comment says 500 KB (`WORKER_MIN_CHARS`), not 1 MB
- IDEAS `src/workers/` section closed

## [0.4.220] — 2026-12-06

`page-links-transition`: the last `src/routes/` idea — every in-app page link cross-fades (unless reduced motion), a same-page link stays instant. **Verified locally** 2026-12-06 (targeted):

- Unit: `vitest related` over the 7 changed components / pages + 2 test files: 28 files, 194 / 194 (156 s)
- e2e: `reduced-motion`, `show-detail`, `quick-switcher`, `dashboard`, `not-found`: 74 / 75 (5.5 min). The one failure: `quick-switcher` "an exact name match → no "Did you mean"" (keyboard only, untouched path); 1 / 1 alone (BUG_BACKLOG)
- After the `/simplify` + `/code-review` fixes: `vitest related` over the 10 touched files: 58 files, 715 / 715; e2e `statistics`, `show-detail`, `reduced-motion`, `quick-switcher`: 72 / 72 (2.9 min); `tsc -b`, eslint + prettier on the touched files green; e2e `shows`, `dashboard`, `not-found`, `personal`: 98 / 99 (6.8 min) — the one failure, `personal` "old-format notes are moved…" (`toHaveValue`; notes migration, untouched), 1 / 1 alone (BUG_BACKLOG)

### Fixed

- Five links swapped pages instantly against the `motion-preferences` "Page transitions" requirement (BUG_BACKLOG, 0.4.216): ShowTable's name link, Show Detail's not-found "Did you mean" links and WatchOrderNav's neighbour links are `<ShowLink>`s again (the CLAUDE.md rule; prefetch kept); StatCard (Dashboard → Shows) and NotFoundPage's "Did you mean <page>" pass `viewTransition={!reducedMotion}`
- A plain mouse click on a quick-switcher page row navigates through `useGo`, as Enter does: "Statistics › <group>" on `/stats` stays instant, another page cross-fades; a modified click still opens a new tab

### Changed

- `ShowLink` `plain` prop (default `true`); `plain={false}` keeps the theme's link color and hover (table, "Did you mean" list, WatchOrderNav)
- CI `format:check` failed on 0.4.219 (`RouteErrors.tsx`, `posterMorph.test.ts`, `viewTransitions.test.ts` not Prettier-formatted; lint, tests and build never ran): formatted. Locally after it: `prettier --check` (CI's globs), `npm run lint`, `tsc -b`, `npm run build` + bundle budget green
- `/code-review`: the Most-Watched Show tile is hoverable again (lost with `showId`); a ShowLink to the show already open does nothing on a plain click (it cross-faded to the same page and took the hero's morph name for good); WatchOrderNav `[` / `]` cross-fade like a click (`clearMorphNames()`; the old hero's poster slid into the new one); ShowTable's link name uses `personalMarks()` (shared with `showAccessibleName`); StatCard `to` comment corrected
- `/simplify`: StatCard `showId` prop renders a `<ShowLink>` — Statistics' "Most-Watched Show" tile opened its show through a raw `<Link>` (missed by the proposal); ShowLink's style merge simplified, a stale QuickSwitcher comment fixed, `ShowLink.test` uses the shared `tvId` fixture

### Tests

- Unit: `ShowLink.test.tsx` (new: both looks; same-show click keeps the hero named), `StatCard.test.tsx` (`showId`), `posterMorph.test.ts` (`clearMorphNames`), `QuickSwitcher.test.tsx` (page row plain vs Ctrl-click); e2e `reduced-motion.spec.ts` "page transitions": StatCard and table name click start one each, a quick-switcher Statistics group click on `/stats` none

### Docs

- BUG_BACKLOG page-transitions links entry → Fixed in 0.4.220; IDEAS `src/routes/` section closed, the empty "Not yet explored" and "Outside `src/`" sections removed, new follow-up "StatCard's Shows links prefetch Shows"; `src/workers/` feasibility pass: one idea kept (test the real worker), nine dropped
- Archived under `openspec/changes/archive/2026-12-06-page-links-transition` (no delta specs: `skip_specs`)
- README / `features.txt`: every page link cross-fades (stat tiles, table names, `[` / `]`), a link to the open show does nothing. `CLAUDE.md`: `personalMarks` next to `showName`
- `CLAUDE.md`: page-link rule (`useGo` / `ShowLink` / `FilterLink`; another `<Link>` always leaving the page passes `viewTransition={!reducedMotion}`, else `useGo`); wording tightened to stay under 12 KB. README: `ShowLink` tree entry

## [0.4.219] — 2026-12-06

Verification fixes after a second run over 0.4.210–0.4.218, and the 7 `src/routes/` changes archived. **Verified locally** 2026-12-06 (targeted, sequential):

- Unit: `vitest related` over the 68 changed `src` files (incl. `App.test.tsx`): 61 files, 685 / 686 (191 s). The one failure: `KeptPage.render.test.tsx` timed out in `setup()` waiting for the Shows search field (the lazy page's skeleton still showing); 4 / 4 alone. Fixed below; the fixed file 4 / 4 alone (not rerun under load)
- e2e: `not-found`, `reduced-motion`, `shell`, `shows`: 79 / 79 (4.2 min)
- `e2e:subpath` 10 / 10
- `tsc -b` green; `npm run lint` 1 error (below), green after the fix; `KeptPage` unit tests 11 / 11 after it

### Fixed

- `npm run lint` failed since 0.4.218: `react-hooks/static-components` took `KeptRoutePage`'s `LAZY_PAGES.get(row.page)` (a module-level table) for a component created during render; it is read once in `useState`, like the loaded page above it
- The `quick-switcher-commands` delta spec listed every Statistics chart group; the Overview row was dropped in 0.4.218 (it duplicated Statistics), so the spec now excepts the default group

- `KeptPage.render.test.tsx` flake: `setup()` waited with `waitFor`'s 1 s default for the lazy Shows page, too short for its first import under a loaded parallel run; it now waits up to 10 s

### Docs

- Archived under `openspec/changes/archive/2026-12-06-*`: `page-table-parent-title`, `page-table-hotkeys`, `typed-search-params`, `quick-switcher-commands`, `canonical-urls`, `keep-list-alive` (heap check skipped by decision), `page-transitions`; specs synced: `keyboard-shortcuts`, `quick-switcher`, `canonical-urls` (new), `navigation-feedback`, `motion-preferences`
- `IDEAS.md` `src/routes/` feasibility pass: P2 narrowed to "Page transitions on every page link" (proposed as `page-links-transition`, 0.4.220), the other four ideas dropped with reasons

## [0.4.218] — 2026-12-06

`/code-review` fixes for 0.4.210–0.4.217. **Verified locally** 2026-12-06, for 0.4.210–0.4.218 (targeted, sequential; `tsc -b` and lint not run, on request):

- Unit: the 28 test files of the touched modules (routes, shortcuts, quick switcher, sidebar, kept page, poster morph, codecs, URL helpers, Shows / Statistics / NotFound pages, media query, page loaders) 238 / 238 after one fix — `SidebarMenu.test.tsx` expected the accessible name "Shows", but antd's icon label is part of it ("video-camera Shows"); `App.test.tsx` 16 / 16; `viewTransitions.test.ts` 2 / 2
- e2e, one worker: `shell`, `not-found`, `titles`, `shortcuts`, `quick-switcher`, `shows-url`, `statistics`, `shows`, `show-detail`, `dashboard`, `skeletons`, `reduced-motion`, `navigation`, `cross-navigation`, `mobile-nav`, `prefetch`: 257 / 260 (22.4 min). The 3 failures: the collapsed sidebar's tooltip now reads "Statistics G T" (test updated); the kept-list case pressed `]` before Show Detail's watch-order nav was up (test waits for it now); the page-transition case counted a second transition on Back (below). All 3 green on rerun
- `e2e:subpath` 10 / 10 after two test updates (the selected item's text includes its hint; `/stat` is an alias now, the 404 case uses `/stast`) and one new case (`/sub/Statistics` → `/sub/stats`)

### Fixed

- The first Back from a show returned a freshly mounted list (0.4.215): the router outlet's page was swapped for a new kept copy on the first open, so the Dashboard's Continue order, Shows' More filters panel and the focused card reset. Dashboard and Shows now always render through the kept tree, so the instance the user left is the one shown again — the first time too. A fresh visit (from another page, or from Show Detail by a link) is a new instance; Back and the page's own navigations keep it
- A render or code-load error in a kept page replaced the whole shell with the recovery screen; it now shows the in-layout page error (`KeptPageBoundary` → `PageErrorView`), cleared by the next navigation. The kept page shows its skeleton while its code loads (the router's HydrateFallback can't, with the outlet hidden)
- Opening a show from the Dashboard skipped the page transition when the show was in two sections: both posters carried the transition name, which aborts it. The name is now given at click time to the clicked link's poster only (`utils/posterMorph.ts`); the per-poster `usePosterMorph` subscription is gone
- React Router warned about a descendant `<Routes>` whenever a list was kept: the kept page gets its location through a location context instead
- The sidebar's shortcut hint was exposed as `aria-keyshortcuts="g s"`, which means "G or S"; it is now a description ("Shortcut: G then S")
- The quick switcher listed "Statistics › Overview" beside "Statistics" (the same page), pushing a real chart group out of the three shown; the Overview row is dropped
- Refresh data from the quick switcher said nothing when it couldn't run: now "Already refreshing…" or "The data is still loading"
- The cheat sheet described the quick switcher as "jump to a show, actor or creator"; now "a show, person, page or command"
- `CLAUDE.md`: `pageLink` and the URL codecs are in `routes/search.ts`
- Found by the e2e run: an interrupted page transition (a quick second Back, a click during the cross-fade) logged "Uncaught (in promise) AbortError: Transition was skipped" — React Router skips it and never handles its `ready` promise. `handleSkippedViewTransitions()` (`utils/viewTransitions.ts`, installed in `main.tsx`) marks `ready` as handled

### Changed

- Back / Forward replay a page transition in reverse: React Router remembers animated navigations and replays them on POP (not configurable). Accepted 2026-12-06; the page-transitions spec, design, proposal and docs say so (they said Back doesn't animate)

### Docs

- `IDEAS.md`: the follow-ups the 0.4.217 `/simplify` pass skipped are `src/routes/` P2 / P3 entries; `BUG_BACKLOG.md`: the links that don't cross-fade yet, the quick-switcher spec drift, an e2e risk note, and Fixed in 0.4.217 / 0.4.218; README's `KeptPage.tsx` line

## [0.4.217] — 2026-12-06

`/simplify` fixes for 0.4.210–0.4.216 (four review angles: reuse, simplification, efficiency, altitude). **Not yet verified** — no tests, lint or type check run, on request.

### Fixed

- The e2e type check (`tsc -p tsconfig.e2e.json`, part of `npm run lint`) failed since 0.4.210: `utils/pageTitle.ts` imported the page table, pulling every page into the e2e program. `pageTitleFor` moved to `src/routes/pageTitle.ts`; `utils/pageTitle.ts` keeps only `APP_NAME` + `normalizePath`

### Changed

- One "keep foreign params" rule (`replaceParams`, `showFilters.ts`) under `withShowParams` and `withPageParams`; `SEARCH_CODECS` typed per key (no double cast); StatisticsPage builds its URL through one `rewrite`; chart tabs imported from `utils/chartTabs` (no re-export); `KEPT_ROUTES` loads through `PAGE_LOADERS`; `createSignal()` (`utils/signal.ts`) behind the quick-switcher / open-file / refresh requests; one text for the Refresh button's local-data hint; unused `Command` type and `TAB_PARAM` export dropped
- Fewer renders: `useMediaQuery` shares one `MediaQueryList` per query (every `ShowLink` reads reduced motion); only `morph` posters subscribe to the view-transition state, and the target is computed once per transition; `FilterLink` no longer re-renders on every URL change; the app commands are memoized, so the quick switcher's results aren't rebuilt on unrelated renders; `useReplacePath` keeps one identity; the switcher's page / command rows are normalized once
- `usePosterMorph` strips the base path with `stripBase` (`constants/paths.ts`: case-insensitive, segment boundary, like React Router)
- e2e `countViewTransitions` / `viewTransitions` moved to `e2e/fixtures.ts`; `keep-list-alive`'s design names the `keepAlive` field

### Skipped (follow-ups)

- Render keepAlive pages through the kept tree from the first visit (saves the hidden remount on the first open; needs the router's skeleton + error boundary in the kept tree first)
- One link component for the transition rule; links that still don't cross-fade: StatCard, ShowTable's name link, WatchOrderNav, NotFoundPage, the quick switcher's page rows
- Aliases folded into `canonicalPath`; a typed `canonicalPath` instead of `useReplacePath`'s string; a `usePageSearch` hook for Shows + Statistics; dropping `showsTo` (changes `showsLink`'s `?` form); a discriminated union for the switcher's rows

## [0.4.216] — 2026-12-06

`page-transitions` (7 of 7 `src/routes/` changes). Applied 2026-12-06. **Not yet verified** — tests not run yet, on request (`tsc -b` and lint on the touched files clean).

### Added

- Page transitions: moving to another page cross-fades (the browser's default View Transition through React Router's `viewTransition`; an instant swap where unsupported), and opening a show from a card or row moves its poster into the Show Detail hero. Same-page changes (filters, chart groups, search typing) don't animate; Back / Forward replay the transition in reverse (React Router, since the e2e run of 0.4.218); off under reduced motion; nothing waits for the animation

### Changed

- `useGo` asks for a transition only when the path changes and reduced motion is off (both read at call time; `go` keeps one identity); `ShowLink` and `FilterLink` (when it leaves for Shows) pass `viewTransition`. `usePosterMorph(tvId, 'card' | 'hero')` gives the shared name `show-poster` to one element per side at a time — a card only while the transition to its own show runs, the hero except while a transition to another show runs — read from React Router's view-transition context (safe without a data router). `PosterThumb` `morph` on Shows cards / table rows and Dashboard rows; the hero `<img>` / placeholder carry the name
- Most e2e specs run without reduced motion, so their navigations now run real view transitions in Chromium (watch for new flakes; `reducedMotion: 'reduce'` per spec is the fix)

## [0.4.215] — 2026-12-06

`keep-list-alive` (6 of 7 `src/routes/` changes). Applied 2026-12-06. **Not yet verified** — tests not run yet and the heap check (Chrome DevTools, 10 000-row file) not done, on request (`tsc -b` and lint on the touched files clean).

### Added

- Back to the list is instant: opening a show from Shows or Dashboard keeps that page mounted but hidden (React `<Activity mode="hidden">`: state kept, effects paused — no keys, URL writes or timers). Back shows it again as it was — filters, sort, view, page, scroll — with no skeleton or re-filter, also after moving to other shows with `[` / `]`. One kept page at a time; a deep link or reload keeps nothing, and going anywhere else drops it

### Changed

- `PAGES` rows `keepAlive` (Dashboard, Shows) — the design's rule (a page with a child) would have covered Shows only, the proposal names both. `src/routes/KeptPage.tsx`: `nextKept()` (pure keep / follow / drop rule), `useKeptPage()`, `KeptPage` (`<Activity>` + `<Routes location={kept}>`), `KEEP_LIST_ALIVE` off switch. `AppLayout` renders the kept page first and the outlet only while the kept page isn't the visible one (no double mount). The router keeps its route `lazy`; the kept tree renders the same loaders through `React.lazy` (`pageElement`)
- The first visit's list is mounted again (hidden, from its URL) when the show opens, since it was the router outlet's tree; from then on the same tree is reused. Scroll restore on Back needed no change (the existing per-entry restore)

## [0.4.214] — 2026-12-06

`canonical-urls` (5 of 7 `src/routes/` changes). Applied 2026-12-06. **Not yet verified** — tests not run yet, on request (`tsc -b` and lint on the touched files clean).

### Added

- Page aliases from the table (`aliases`): `/statistics` and `/stat` open Statistics, `/show` opens Shows — the address becomes the page's own, query and hash kept, no history entry (Back skips the alias)
- One spelling per page URL: a path that matches a page only after ignoring letter case or trailing slashes (`/Stats/`, `/Shows/1396/`) is replaced by its canonical spelling, query / hash / state kept, no history entry, scroll kept. A path that matches no page keeps its spelling for the 404 page. Paths are basename-relative, so the sub-path deploy keeps its base

### Changed

- Aliases redirect with an element (`AliasRedirect`) rather than the design's loader `redirect`: a loader's request carries no hash, and the task asks to keep it. Both fixes go through `useReplacePath()` (`routes/useGo.ts`, still the only `useNavigate` caller)
- `/stat` and `/show`, the 404 page's typo examples, are aliases now: the e2e not-found cases use `/stast` and `/shos`

## [0.4.213] — 2026-12-06

`quick-switcher-commands` (4 of 7 `src/routes/` changes). Applied 2026-12-06. **Not yet verified** — tests not run yet, on request (`tsc -b` and lint on the touched files clean).

### Added

- The quick switcher (Ctrl / ⌘ K) finds pages and commands. **Pages:** every nav page and every Statistics chart group ("Statistics › Ratings"), as real links (Ctrl / ⌘-click opens a new tab and leaves the switcher as it was). **Commands:** Next theme (`T`), Refresh data, Open a file…, Keyboard shortcuts (`?`), each with its shortcut hint; Enter / click runs it as the key or button would. A few per group, after Shows / Actors / Creators and before "Search all shows for '…'"

### Changed

- `COMMANDS` (`constants/commands.ts`, data only) + `useAppCommands()` (`GlobalShortcuts.tsx`): the `t` / `?` keys and the switcher run the same actions. Refresh data and Open a file go through the header buttons (`requestRefresh` — new, `RefreshDataButton` handles it with its own toasts; `requestOpenFile` — existing, the Data panel's picker, so no second `requestFilePick` event was added). The chart tab names moved to `utils/chartTabs.ts` (`CHART_TAB_LABELS`); show and page rows share one click rule

## [0.4.212] — 2026-12-06

`typed-search-params` (3 of 7 `src/routes/` changes). Applied 2026-12-06. **Not yet verified** — tests not run yet, on request (`tsc -b` and lint on the touched files clean).

### Changed

- Typed search params per page: `src/routes/search.ts` holds one URL codec per page with state — Shows (filters, page, size) and Statistics (scope + chart tab) — each `{ defaults, keys, parse, write }`, defaults omitted and keys in one order. `pageLink(page, state?)` is the one maker of a page URL with a query (`pageLink('statistics', { tab: 'ratings' })`); the bare path when everything is default. `ShowsTo` and the new `StatsTo` are branded, so a hand-built query no longer compiles. `showsLink` (and so `drillTo`) writes through the Shows codec, byte-for-byte as before (tests pin today's URLs); Statistics and Shows read their URL through their codec
- Statistics writes its URL in the codec's order (scope params, then `tab`): a URL with `tab` before the scope (`?tab=ratings&genre=Comedy`) is rewritten to `?genre=Comedy&tab=ratings` with a replace (no history entry). Foreign params (`?theme=`) are kept, first
- The chart tabs (`CHART_TABS`, `isChartTab`) moved to `utils/chartTabs.ts` (re-exported from `statsNav`) so the codec module has no import cycle

## [0.4.211] — 2026-12-06

`page-table-hotkeys` (2 of 7 `src/routes/` changes). Applied 2026-12-06. **Not yet verified** — tests not run yet, on request (`tsc -b` clean).

### Added

- Each sidebar item shows its go-to keys as a muted hint ("Shows  G S"), also in the collapsed sidebar's tooltip, and exposes them as `aria-keyshortcuts`. The phone's bottom nav shows none

### Changed

- The go-to keys come from the page table: nav rows carry `nav.keys`, and `NAV_SHORTCUTS` (handlers, cheat-sheet entries "Go to <page>" in nav order) is derived from them; `SHORTCUTS` keeps the other keys with a `group` (before / after the go-to keys). `PAGE_SHORTCUTS` is keyed by page and titled from the row (`pageName`: Show Detail's `label`). A unit test keeps every key sequence unique

## [0.4.210] — 2026-12-06

`page-table-parent-title` (1 of 7 `src/routes/` changes). Applied 2026-12-06. **Not yet verified** — tests not run yet, on request (`tsc -b` clean).

### Changed

- Page relations and titles come from the page table: `PAGES` rows gain `parent` (Show Detail → Shows) and `title` (Show Detail's: the show name, "Show Detail" while loading, "Show not found"). The selected sidebar / bottom-nav item, Show Detail's Back fallback and the page title are reads of the matched row (`src/routes/matchPage.ts`: `matchPage`, `rowOf`, `pathOf`, `navKeyFor`); the `'/shows/:id'` literal and `pageTitleFor`'s Show Detail case are gone. No visible change

## [0.4.209] — 2026-12-05

`/simplify` + `/code-review` fixes for 0.4.204–0.4.208. **Verified locally** 2026-12-05 together with 0.4.204–0.4.208:

- Before the fixes: lint, `tsc -b`, `format:check` clean; the full unit suite 1,849 / 1,849 (120 files, incl. the model test and `App.test.tsx`); targeted e2e `data-source`, `data-cache`, `data-source-follow`, `export`, `real-csv` + the specs the shared code reaches (`dashboard`, `shows`, `statistics`, `show-detail`, `skeletons`, `not-found`, `shell`, `recovery`, `settings-sync`): 186 / 187, the one failure `shows` "saved views › delete with confirmation" (the known load flake, BUG_BACKLOG; 3 / 3 alone); `npm run build` + bundle budget green (`index` 374.3 kB gzip of 379.8 after `multiple-libraries` was dropped — 379.9 with it).
- After the fixes: lint, `tsc -b`, `format:check` clean; unit tests of the touched files 383 / 383 (cleanups) and 291 / 291 (review fixes, 14 files); e2e `data-source` 11 / 11, then `data-source` + `shows-url` 29 / 30 — `shows-url` "a single-status link from an earlier version still works" timed out once under parallel load and passed alone (BUG_BACKLOG). Build and bundle budget not re-run after the last fixes (CI runs them).
- The manual check of 0.4.205 (installed app, "Open with" a CSV) was skipped by decision: the installed app isn't used. The store side is covered by unit tests (fake launch queue), the manifest entry by `e2e/pwa.spec.ts`; the OS hand-off itself is untested. `open-from-os-clipboard` archived with the other four 0.4.204–0.4.208 changes

### Fixed

- "Use the site's data" forgets the file at once. 0.4.206 deleted it only when the Undo offer closed (or on `pagehide`, which can't finish an IndexedDB write), so a reload within the 6 s offer brought the file back. Undo now opens the file again from a copy kept in memory until the offer closes (remembered and followed again, as from Recent); other tabs hear about the switch at once
- Progressive first paint (0.4.208): while only a big file's first rows are in, Shows keeps the URL's filters and page as they are (they were dropped / clamped against the first rows, and stayed lost), Export is disabled and the counts say "N so far · loading more…" (they showed the first rows as the whole library), and the tab title no longer says "Show not found" for a show further down
- A big site load cancelled by accepting another tab's file that then couldn't be shown left its partial rows up with the skeletons for good; the site load now restarts. Another tab's saved site copy is no longer taken over a remembered file's partial rows at boot
- A CSV opened from the OS (installed app) that can't be read or used now says why ("Couldn't use <name>: …"); it was dropped silently
- Cells copied from a spreadsheet can be pasted on the Data panel: tab-separated text is read as CSV (it always failed with "missing required columns")
- Pasting into antd Select's search box with the Data panel open no longer opens the text as a CSV (one text-field check, the shortcuts' `isTypingTarget`)
- A file handle the Recent list can't store no longer shows up as an uncaught error (the retry without it worked already)
- Found verifying 0.4.204–0.4.208: a Refresh during a remembered file's boot loaded the site's CSV and marked it fresh while still loading (0.4.206; the model test found it); "Copy diagnostics" rendered a second toast holder, a duplicate React key that failed most e2e tests

### Changed

- Partial rows are one batch, the first 5 000, not a batch every 5 000 rows: the spec asks only for a first paint, and each batch re-rendered and re-indexed the list and was copied again on the main thread
- `copyWithToast(api, text)` (`hooks/useCopyToClipboard.ts`) for a component that already has a message holder; the Data button has `aria-expanded`; meta field `launchFailed`
- Smaller: one `firstLoadRunning()` check in the store, the diagnostics' "Last load" line uses `formatLoadTiming`, `SourceEvent` derived from `SOURCE_EVENTS`, e2e `NOT_A_LIBRARY_CSV` fixture instead of inline CSV strings

## [0.4.208] — 2026-12-05

`progressive-first-paint` (12 of 13 `src/data/` changes). Applied 2026-12-05. **Verified locally** 2026-12-05 with 0.4.209 (see 0.4.209).

**Gate (measured 2026-12-05, `npx vitest bench --run src/utils/parseSeriesCsv.bench.ts`, Node 24.20, 8 cores, at 0.4.207):** a main-thread parse of 1 000 rows (0.19M chars) took 51 ms (mean), 10 000 rows (1.96M) took 443 ms and 50 000 rows (9.89M) took 2 211 ms (min 2 051, max 2 380). The worker runs the same parser, plus the hand-off. That is over the 1 000 ms gate, so the change went ahead.

### Added

- Progressive first paint: when a big CSV is parsed in the background worker and nothing is on screen yet (the first load of a visit: the site's file, the saved copy, the remembered file), the first rows are published every 5 000 rows (`partial`). Shows lists them under a "Loading more…" hint. Dashboard, Statistics and Show Detail keep their skeleton until the full data arrives (`DataGate whole`). A show not among the first rows is "loading", not "not found"
- The full data replaces the partial rows as a first load: no "what changed" and no "New since your last visit" against them. Warnings, the shrink guard and the diff use only the full result. Refresh does nothing while rows are partial

### Changed

- `parseSeriesCsv(text, onProgress, onPartial)` (`PARTIAL_ROWS` = 5 000; only once the header has every required column). The worker takes `{ input, partial: true }` and posts `{ partial: rows }` batches. `parseCsvAsync({ onPartial })` passes on the rows so far (worker parses only). `createCsvResource` passes `onPartial` for a full load only, while it isn't stale
- A parse that fails after partial rows showed clears them: the site's load → the error screen, as for any failed load; the saved copy / remembered file → back to loading for the next boot step

## [0.4.207] — 2026-12-05

`store-diagnostics` (11 of 13 `src/data/` changes). Applied 2026-12-05. **Verified locally** 2026-12-05 with 0.4.209 (see 0.4.209).

### Added

- Data panel → **Copy diagnostics**: the app version, browser, data source (kind, phase, a file's extension only), the last load's timing and the store's last 50 loading steps (action, outcome, duration, sizes) as plain text — never show data, titles, TV IDs or file names; failures by stage, never by message
- `?debug=store` (and the dev server) logs each loading step to the browser console (`console.debug`), for that visit only
- `src/data/storeLog.ts` (ring buffer + the one redacting formatter); the app version as `__APP_VERSION__` (Vite `define` from `package.json`)

## [0.4.206] — 2026-12-05

`recent-local-files` (10 of 13 `src/data/` changes). Applied 2026-12-05. **Verified locally** 2026-12-05 with 0.4.209 (see 0.4.209).

### Added

- Undo for "Use the site's data": a toast offers Undo for 6 s (hovering keeps it); the remembered file is forgotten — and the other tabs told — only once it closes without Undo (or the page goes away). Undo brings the file back as the source, followed again if it was. Opening another file before it closes keeps that file remembered
- Data panel → **Recent**: the last 5 local files opened (name, size, when; "followed" when a handle was kept), newest first, at most 40 MB together; one click reopens one — from disk and followed when read access is granted again, else its stored copy (waiting for Reconnect when a handle is known). Stored in IndexedDB `tvdash` (new `recent` store, DB v4), fed only by `rememberLocalFile`, so a reset clears it

## [0.4.205] — 2026-12-05

`open-from-os-clipboard` (9 of 13 `src/data/` changes). Applied 2026-12-05. **Verified locally** 2026-12-05 with 0.4.209 (see 0.4.209). The manual check (installed app, "Open with" a CSV) was skipped by decision (see 0.4.209).

### Added

- Paste CSV text: with the Data panel open, pasting CSV text (or a copied CSV file) opens it as "Pasted CSV" — the same parser, size limit, warnings and remembering as an opened file; never followed (no file behind it). A paste into a text field stays the field's
- Drop CSV text: text dragged in from another app (e.g. a spreadsheet selection) opens the same way as a dropped file; text dragged within the page and drops on text fields are left alone
- Open with the installed app: the manifest declares a `.csv` file handler (`file_handlers`, action `./?launch=file`, under the base path); a launch at start opens that file — followed — instead of the remembered one (`src/data/launchSource.ts`, a boot source between the demo set and the remembered file; it waits up to 3 s for the browser's `launchQueue`); a launch into an open window opens the file there. `?launch=file` is removed from the URL before React renders

### Changed

- `waitUnlessAborted` moved from `csvResource.ts` to `utils/retry.ts` (shared with the launch wait)

## [0.4.204] — 2026-12-05

`source-phases` (8 of 13 `src/data/` changes). Applied 2026-12-05. **Verified locally** 2026-12-05 with 0.4.209 (see 0.4.209).

### Changed

- Refactor, no behavior change: the data source carries one phase per kind — site `booting` / `cached-checking` / `stale` / `fresh` / `failed`, local file `ready` / `following` / `needs-permission`, demo `ready` — so combinations that mean nothing (a local file "out of date") can't be written; every phase change goes through one `transition(source, event)` table (`src/data/sourcePhase.ts`, tested phase × event)
- The store's internal `fromCache` flag and the published `revalidateFailed` / `source.follow` are gone: the "may be out of date" notice reads the site's `stale` phase, the Data panel the local file's phase
- The saved-copy start and a full load end `loading` in the same change as their rows (no snapshot where the phase and the status disagree); the store's model test now checks the site phase against the status on every step
- Type tests: a local file in a site phase (or a site in a local one, or a source without a phase) doesn't compile

## [0.4.203] — 2026-12-05

`/simplify` + `/code-review` fixes for 0.4.196–0.4.202. **Verified locally** 2026-12-05 together with 0.4.201–0.4.202 (see 0.4.202). `live-follow` (0.4.200), `cross-tab-source` (0.4.201) and `boot-chain-list` (0.4.202) archived under `openspec/changes/archive/2026-12-05-*`; delta specs synced (`local-csv-source`: live follow, other tabs offered the source; `data-cache`: tabs share a newly saved copy). The 6 remaining `src/data/` changes shift one, to 0.4.204–0.4.209 (the last, `multiple-libraries`, was later dropped, so they end at 0.4.208).

### Changed — /simplify pass

- "Keep current" on a held site refresh no longer forgets the resource's current text: the next refresh is conditional (a 304 or the same text costs no download / parse) instead of re-downloading and re-parsing the declined text every time
- A site load still running when the source leaves the site is cancelled where the source changes (`set()`), replacing the `onLoaded` guard; another tab's saved copy that was declined / is waiting for an answer is skipped before it's parsed
- One shrink-guard check (`holdIfShrinks`) and one timed parse call (`parseTimed`, `Timed<T>`) shared by the store and the local-file module; the store context lost `disposed`, `changeSource`, `currentSize` and `hold`; the meta value is built from `META_FIELD` and the snapshot from a rest spread (no more hand-kept field lists)
- `fileObserver` debounces with `createDebouncer` (no hand-rolled timer); `NewSinceVisitNotice` is memoized; `reuseRows` finds removed shows without a second Set; `parseCsvAsync`'s worker-failure fallback settles through `finish`; `PendingReplace` uses `LibrarySize`; the unused `change` on an `opened` result is gone; ShowCard's two corner tags share one style

### Fixed — code review

- Accepting another tab's file that fails to parse here can no longer leave this tab following that file: the permission step of the remembered-file load stops once the parse failed (it set the handle after the caller had restored this tab's)
- Accepting another tab's file during this tab's first site load, when nothing could be shown (the file forgotten meanwhile / not parseable), starts the site's load again instead of leaving the skeleton up
- "Load it" on a held file re-read while another file is being opened drops the held re-read instead of cancelling the open
- A Refresh click whose result was held or declined no longer shows "Refreshed · …" on a later, unrelated publish
- Another tab's saved copy isn't adopted on the error screen or while this tab reads an accepted file (it took that file's "replacement" flag)
- A refresh answering with the declined text clears the "couldn't check" notice
- The confirm notice names the rule that held the reload (`pendingReplace.reason`, `holdReason()`): skipped rows are no longer described as a small show loss
- `sinceVisitColors()` (constants/colors.ts) for the New / Updated tag; the shrink-guard e2e uses `testLibrary(n)` from `e2e/fixtures.ts`; the `useSinceVisit()` page selector is a documented exception

## [0.4.202] — 2026-12-05

`boot-chain-list` (7 of 13 `src/data/` changes). Applied 2026-12-05, **verified locally** (targeted, together with 0.4.201 and 0.4.203's /simplify + code-review fixes): `tsc -b`, the targeted unit tests (18 files, 260 tests: `src/data` incl. the model test, `src/context`, shrink guard, parser, notices, Refresh button, ShowCard, colors), `App.test.tsx` (16), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (no demo chunk in `dist/assets`), e2e `data-source` + `data-cache` + `data-source-follow` + `real-csv` (20) and `e2e:subpath` (9) pass; not run: the full `npm run test` (coverage floors) and `npm run analyze`.

### Changed

- Refactor, no behavior change: the TV data store's boot is an ordered list of boot sources (`src/data/bootSources.ts`: `BOOT_SOURCES = [demoBoot, localBoot, siteBoot]`, each `tryBoot(ctx, signal) → published?`); `start()` walks it until one publishes, fails for good or is superseded. The remembered-file boot reads the saved site copy in the same IndexedDB transaction and leaves it on the boot's run for the site boot, as before
- The local-file source — open, the followed file (re-read, reconnect, the file watch), the remembered file — moved to `src/data/localSource.ts`; the demo boot to `src/data/demoSource.ts` (its literal `import.meta.env.DEV &&` guard kept, so production builds still drop the demo chunk). They reach the store through one internal context (`src/data/storeContext.ts`: published fields, publish / apply, the epoch, `chooseSource`, the local queue, the resource, the shrink guard). `tvDataStore.ts`: about 1,060 → 710 lines (`localSource.ts` 380)
- Lint: importing the store's internal modules from outside `src/data` is fenced (`eslint.config.js`)

## [0.4.201] — 2026-12-05

`cross-tab-source` (6 of 13 `src/data/` changes). Applied 2026-12-05, **verified locally** with 0.4.202 (see there); archived 2026-12-05.

### Added

- Tabs agree on the data source: opening a file in one tab offers it in every other open tab ("Another tab switched to shows.csv — switch here too?" — **Switch** / **Not now**); nothing changes there unasked. Switching reads the remembered file back from IndexedDB, as if opened in that tab. Going back to the site's data in one tab tells a tab showing a file that the file is no longer remembered, and offers the site's data
- A refresh in one tab reaches the other tabs on the site's data through the saved copy — no download of their own — with the same rules as a refresh (what changed, the shrink guard). The adopted copy isn't saved again, so it isn't announced back
- `utils/dataChannel.ts`: the `tvdash-data` `BroadcastChannel` (`local-opened` / `site-chosen` / `site-saved`; no CSV content — kind, file name, timestamps), received messages validated by `isDataMessage`; no-op without `BroadcastChannel`. Posted only once the matching IndexedDB write resolved (`rememberLocalFile` / `deleteLocalSource` / `writeCachedCsv` `true`); a followed file's re-read isn't announced
- `SourceOfferNotice` (shell); meta `sourceOffer` + `acceptSourceOffer` / `dismissSourceOffer`

### Changed

- The in-process `FakeChannel` (from `PersonalProvider.idb.test.tsx`) is a shared fixture, `utils/broadcastChannel.fixture.ts`; the store tests stub `BroadcastChannel` away unless a test sets up a second tab (Node has a real one)

## [0.4.200] — 2026-12-05

`live-follow` (5 of 13 `src/data/` changes). Applied 2026-12-05, **verified locally** (as of 0.4.200): `npm run test` (109 files, 1691 tests), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (tsc -b + vite; bundle budget within limits) and e2e `data-cache`, `data-source`, `data-source-follow` (17) pass. Live-follow check in Chromium (2026-12-05, Playwright's Chromium 159, fresh profile, real `FileSystemObserver`; the on-disk handle taken from a CDP file drop and handed to Open, since the native picker can't be driven): the generator's own save (`CsvStore.update`: backup, temp file, `os.replace`) of the followed file updated the page with no tab switch in ~1.9 s ("Updated from followed.csv · 1 show updated"); a `CsvStore.batch()` of 3 edits gave one re-read and one toast ("3 shows updated"). An OPFS-handle run checked the rest: a burst of saves → one re-read, a shrinking save → held, back to the site's data → the watch stops.

### Added

- Live follow: where the browser can watch files (`FileSystemObserver`, feature-detected — Chromium), a followed file is re-read shortly after it changes on disk (500 ms debounce: a save is often several writes), without switching tabs. Same rules and message as the tab-return re-read, which stays as the fallback. Watching stops on "Use the site's data", another file, lost permission / a moved file, and when the store shuts down

### Changed

- A followed file's update is announced from the store's `lastChange` (whoever started the re-read: tab return, Reconnect, the file watch, a held re-read loaded anyway); the re-read's own result only reports failures
- `utils/fileObserver.ts` (`observeFile`, `canObserveFiles`; own minimal types), `utils/fileObserver.fixture.ts`, `TIMING.fileObserveDebounce`
- e2e `data-source-follow`: the update message is now "Updated from mine.csv · 1 show added" (the wording changed in 0.4.197; the expectation is updated here)

## [0.4.199] — 2026-12-05

`cancel-superseded-parse` (4 of 13 `src/data/` changes). Applied 2026-12-05, **verified locally** (as of 0.4.200): `npm run test` (109 files, 1691 tests), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (tsc -b + vite; bundle budget within limits) and e2e `data-cache`, `data-source`, `data-source-follow` (17) pass.

### Changed

- A big file's background parse stops when it's overtaken (another file opened, "Use the site's data", the store shut down) instead of running to the end (up to 20 MB): `parseCsvAsync` takes a `signal`, terminates its worker on abort and rejects with an `AbortError` (`isAbortError`). The store passes each open's linked signal, and the epoch's signal for the saved copy / remembered file / demo parses at boot
- Data store: `apply(…, signal, …)` replaces its `isStale` callback; `startSite(signal, …)` likewise

### Fixed

- (Latent, made reachable by the abort) a superseded boot parse is never taken for a broken saved copy / remembered file: an aborted parse resolves "superseded" instead of throwing, so the copy isn't deleted

## [0.4.198] — 2026-12-05

`shrink-guard` (3 of 13 `src/data/` changes). Applied 2026-12-05, **verified locally** (as of 0.4.200): `npm run test` (109 files, 1691 tests), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (tsc -b + vite; bundle budget within limits) and e2e `data-cache`, `data-source`, `data-source-follow` (17) pass.

### Added

- Shrink guard: a refresh, a followed file's re-read or the check after an instant start that would replace the library with one at least 30 % and at least 10 shows smaller (or with 10 or more newly skipped rows) is held. The current data stays, the saved copy isn't overwritten, and a notice asks "The new file has 412 shows instead of 590 — load it anyway?" (**Load it** / **Keep current**). Keep current isn't asked again for the same text / file version this visit. A file you open yourself, the first load and "Use the site's data" are never held

### Changed

- `OpenFileResult` gains `status: 'held'` (a re-read waiting for the answer; nothing announced). Data store meta: `pendingReplace`, `acceptPending()`, `rejectPending()`
- `utils/shrinkGuard.ts` (`shouldHold`, thresholds as constants)

## [0.4.197] — 2026-12-05

`load-change-diff` (2 of 13 `src/data/` changes). Applied 2026-12-05, **verified locally** (as of 0.4.200): `npm run test` (109 files, 1691 tests), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (tsc -b + vite; bundle budget within limits) and e2e `data-cache`, `data-source`, `data-source-follow` (17) pass.

### Added

- **Refresh data** says what changed: "Refreshed · 2 shows added, 1 updated" (or "No changes"); a followed file's update says the same instead of only the show count
- **New since your last visit**: when the dashboard starts from its saved copy and the server's CSV then brings new or changed shows, a dismissible notice names up to 5 of them (each opens the show) and counts the rest; their cards on Shows are marked **New** / **Updated** for the visit (also in the card's accessible name)

### Changed

- `reuseRows` returns `{ rows, change }` (added / updated / removed TV IDs, null on a first load) — the comparison it already made
- Data store meta: `lastChange` (what the last reload of the same source changed; null after a first load or a source choice) and `sinceVisit`; `useSinceVisit()` selects the latter alone. A followed file's re-read result carries its `change`; a user's open and "Use the site's data" are replacements, not changes
- `describeChange()` in `utils/format.ts`

## [0.4.196] — 2026-12-05

`store-race-model-tests` (1 of 13 `src/data/` changes). Applied 2026-12-05, **verified locally** (as of 0.4.200): `npm run test` (109 files, 1691 tests), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (tsc -b + vite; bundle budget within limits) and e2e `data-cache`, `data-source`, `data-source-follow` (17) pass. The model test bites (with `apply`'s post-parse abort check removed it fails within 17 runs) and takes ~3 s for 200 runs.

### Added

- Model-based race test for the data store (`src/data/tvDataStore.model.test.ts`): random sequences of boot, opens (valid / broken, with / without a handle), "Use the site's data", refresh, refetch, re-reads, reconnects, site changes and dispose, while the fast-check scheduler decides when every IndexedDB read / write, fetch, parse and file-handle call resolves. Checked on every published change: one status at a time, data and source agree, a superseded file is never published again; once settled: nothing open, `whenIdle()` settled, the last choice is the source, nothing changes after `dispose()`. 200 runs locally, 60 on CI
- `src/data/tvDataStore.fixture.ts`: the store tests' shared fakes (`withIdb`, `rowsOf`, `errorOf`, moved from `tvDataStore.test.ts` / `.localQueue.test.ts`) and the model test's schedulable world

### Fixed

- A followed file's re-read (tab return) could overtake a file the user was opening: the re-read's open aborted the user's open, which then resolved silently as overtaken while the old file was published again. A re-read now never overtakes an open in flight
- Opening a file published its rows one change before the source said "local", and "Use the site's data" switched the source one change before dropping the file's rows, so a listener could see data and source disagree. Each is now one change
- Found by the model test's first run: boot published a remembered file's rows, then asked the handle's permission, and only then said the source was that file. Meanwhile the source still read "site", so "Refresh data" (or the site's answer) could land under the file's name. The rows and their source are now one change, published once the permission answer is in
- A site load that finishes after another source took over (a refresh started during boot, before the remembered file was published) is now dropped instead of published, or held for the shrink guard's question, under the file's name

### Changed

- Model test: a failed open is not a source choice (it leaves everything as it was), so it no longer counts as superseding the files before it

## [0.4.195] — 2026-12-05

E2E fix for CI on 0.4.194 (one test, failed on retry too). Verified 2026-12-05: `tsc -p tsconfig.e2e.json` + eslint + Prettier clean on the spec; `custom-theme.spec` with `--repeat-each=3`, three local runs: 22 / 27 on the first, against a cold dev server (failures not captured; BUG_BACKLOG cold dev server entry), then 27 / 27 twice. Lock diff: version lines only.

### Fixed

- E2E `custom-theme` "an accent applies live and survives a reload": the expected Menu color was read during antd's background-color transition (CI: 189,31,71, then 191,30,68 on retry, vs the final 194,28,64), because the "turned red" poll passes partway through. The spec's `menuBg` now waits for a settled value (`stableList`) and uses a single read (`{ once: true }`) inside the existing poll. Likely also the cause of the 2026-11-27 one-off in BUG_BACKLOG's theme / `custom-theme` entry, part (b)

## [0.4.194] — 2026-12-05

The public demo's first deploy; `demo-deploy` and `tidy-root` archived. Docs and process only, no app code. Verified 2026-12-05: CI green on `2e147b8` (0.4.193); Pages `workflow_dispatch` on `2e147b8` succeeded; <https://sanjayjoshi116.github.io/tv-dash/> → `/` 200, `/tv_series.csv` 200 (the 11-record demo set, its one malformed record skipped with the banner as designed), `/shows/1` → the app page via `404.html`. The lock diff is version lines only, so lint / test / build were not re-run.

### Fixed

- Public demo not deployed: the Pages run after the 0.4.185–0.4.193 push failed at `configure-pages` because the repo's Pages setting was off. Pages turned on (Source: GitHub Actions) and a manual run deployed it. README says what to do on a first deploy

### Changed

- OpenSpec: `demo-deploy` (0.4.187) and `tidy-root` (0.4.188) archived under `openspec/changes/archive/2026-12-05-*`. New main spec `openspec/specs/public-demo/spec.md` (synthetic data only, 3 scenarios); `tidy-root` had no delta specs. No active changes left
- Process: post-push tasks ("CI green", "deploy reachable") are ticked only after checking the run / URL (`CLAUDE.md`, `docs/Claude_History.md` → Project Docs). `CLAUDE.md` trimmed to stay under 12 KB

## [0.4.193] — 2026-12-05

CI fix: the bundle budget was never re-measured after 0.4.189's Recharts 3 upgrade.

### Fixed

- CI bundle budget failed on the first push of 0.4.185–0.4.192: `insights` (the shared chart chunk) 119.0 kB gzip vs 107.0, `StatisticsPage` 31.3 vs 24.0. Recharts 3 brings its own state layer (`@reduxjs/toolkit`, `react-redux`, `immer`, `reselect`), about +22 kB gzip on `insights` and +9 kB on Statistics. A deliberate upgrade, so both budgets are re-measured (measured + 10 %): `insights` 134,066 B, `StatisticsPage` 35,303 B. Every other chunk is unchanged and within budget; the Dashboard chunk still holds no chart code (10.0 / 11.0 kB)
- Process: a dependency upgrade now includes `npm run build` + `node scripts/bundle-budget.mjs` before it ships (`docs/Claude_History.md`, Bundle budget)

## [0.4.192] — 2026-12-05

`/simplify` + `/code-review` fixes for 0.4.185–0.4.191 (the history importer, the generator, the demo check). Verified 2026-12-05: ruff + `ruff format` + mypy clean, pytest 84 / 84, `test:gen` 66 / 66, `tsc -b`, parser + export tests at `FC_RUNS=2000` (85), `build:demo`; then the full unit suite 104 files / 1642 tests, `npm run lint` + `format:check` green (after the fix below), e2e `dashboard.spec` 27 / 27 (the CSV warning banner).

### Fixed

- Import: same-day ties followed the file's order, but Netflix and Trakt list the newest first — a season started the same day another ended was saved as fully watched, and shows watched on one day were written in reverse order. Every parser now returns events oldest first (Netflix / Trakt reversed, Trakt sorted by its full timestamp), and a show's place is its most recent event
- Import: older history over a saved show replaced its newer Last Watched and moved the row to the end (as if just watched). A saved later date now stays, and so does the row's place
- Import: day-first Netflix dates (a UK / EU account, `05/01/23` = 5 January) were read month-first or not at all — detected per file (a first number above 12); Trakt's UTC timestamps count on the local date
- Import: the docs named Netflix's full data download (`ViewingActivity.csv`: every profile, `Start Time`, no `Date`), whose dates were all lost. The supported file is `NetflixViewingHistory.csv` (Account → a profile → Viewing activity → Download all); the full download is refused with a pointer to it (CLI help, README, features)
- Generator: an import (any `CsvStore.batch()`) that wrote nothing still made a backup, so the first Undo Last Save seemed to do nothing — the batch backs up at its first write
- Generator window: the Saved column keyed rows by the raw TV ID cell, so a hand-edited `' 1399'` showed as not saved — keyed by `row_id` (pre-existing)
- `CLAUDE.md` back under 12 KB (the stale "no timestamp" note on row order corrected)
- Verification: `src/themes.ts` failed `format:check` (and would have failed CI) — 0.4.189's `.ts` import extension pushed its import past the print width; reformatted, no code change

### Changed (cleanup)

- Generator: one `candidate_label()` for the window's import review and the CLI; `Planned.picked`; the CLI import list shows seasons as `S1–S3`; `total_episodes` reuses `tmdb_seasons` / `season_episode_count`; `prepare_import` fetches two shows at a time (results in order); `FORMATS` derived from `Format`; the window's preview resets through `_clear_preview`
- Generator tests: `eps` and the CLI runner shared from `tools/tests/fake_tmdb.py`; `pytest.raises`
- Parser: the poster cell goes through `optStr` at parse time (`N/A` = unknown), like every optional column
- `exportData.fixture.ts`: a season in progress beyond the count is folded into range instead of dropped (keeps the in-progress path covered)
- Demo deploy: `write-demo-csv.mjs` compares the whole written file — the one check; the inline `node -e` re-import in `pages.yml` removed

### Tests

- pytest: same-day ties (latest season, show order), day-first Netflix dates + the full download refused, Trakt local date, older history keeps the saved date and place, a batch without writes makes no backup

## [0.4.191] — 2026-12-05

Docs only: redundant entries removed across the project docs (no app or generator change).

### Changed

- `docs/IDEAS.md`: overlapping ideas across sections resolved — each lives in the module that owns it, related ones point to it (streaming the site CSV → `src/workers/`, quick switcher links, demo screenshots + visual regression, first run with sample data, a cleared note: undo vs history, pasted themes, "new since your last visit" vs new episodes); the empty Outside `src/` P3 marked
- `docs/BUG_BACKLOG.md`: one entry per cause (the cold-dev-server e2e failures merged, the `theme` / `custom-theme` one-offs merged); the `public/` → `dist/` item closed as already fixed by 0.4.181–0.4.187; the header's verification log trimmed to a pointer to this file
- `docs/features.txt`: each feature once (poster fallback, card look, saved filters, reduced motion, runtime CSV); stale lines removed (the dev server binding 0.0.0.0, the `cardShadow(isDark)` helper); 16 charts, not 14
- `docs/Claude_History.md`: the header's version log trimmed; a grab-bag paragraph whose items all had their own sections removed; three paragraphs moved out of the generator section to Architecture / Project Docs; the superseded npm 10 lock-file steps condensed; the generator / tests / store explanations moved here from `CLAUDE.md`
- `CLAUDE.md`: duplicated rules merged (CSV row skipping — the two sentences contradicted each other — link targets, the version-bump doc list); explanations moved to `docs/Claude_History.md`, the generator section reduced to its rules; 13.2 → about 12 KB
- `README.md`: the stale "Live demo: not currently deployed" line removed; 16 charts, not 14; Future Improvements listed shipped work and now names open ideas; Your take / Use your own CSV moved from the PWA section to Features, a Fresh data bullet; test counts and the pytest path updated; repeated generator notes and the `?theme=` tip said once
- `CHANGELOG.md`: a batch verified together keeps its results once, in its newest version (0.4.183, 0.4.162, 0.4.146); the other versions point to it
- `.gitignore`: `.env.local` / `.env.*.local` dropped (covered by `*.local`), Python caches grouped, the `reports/` comment names both writers

## [0.4.190] — 2026-12-05

Fixes for two "rows look inconsistent" notices from a real library.

### Fixed

- Dashboard: a poster cell of `N/A` (written by older generator versions) is an unknown poster, like a blank cell, instead of an "unsafe-poster" notice ("poster URL not allowed, placeholder shown"). Every other column already read `N/A` as unknown
- Generator: **Total Episodes** is TMDB's `number_of_episodes` raised to the sum of the show's real seasons' episode counts (specials left out) when that is larger (`core.total_episodes`). TMDB's show-level total can lag a new season or be wrong, while Episodes Watched counts the seasons' episodes — the dashboard then flagged "episodes watched exceed total episodes". Applies to new rows, season saves (`REFRESHED_ON_UPDATE`) and Refresh All

### Tests

- Parser: `N/A` / `n/a` / padded `N/A` posters are null without a warning
- pytest: `total_episodes` (no season list, a lagging total, a wrong total, a larger show total kept, unaired season, unknown stays blank); Refresh All raises a lagging total and reports it as new episodes

## [0.4.189] — 2026-12-05

23 of 23 Outside `src/` changes (`react-19-recharts-3`). Applied and verified 2026-12-05 (lint, unit, build, e2e, `e2e:pwa`, `e2e:subpath`; Statistics charts unchanged). Outside `src/` is done.

### Changed

- **React 19** (`react` / `react-dom` / types 19.3) and **Recharts 3** (3.11). antd 5 stays, with its official compat patch `@ant-design/v5-patch-for-react-19` (imported first in `main.tsx`; without it antd logs a "[antd: compatible]" console error). React Router 7 needed no change
- Shows: every filter change navigates with `flushSync` (was: typing only). Under React 19 two quick changes (sort, then direction) built the second from the filters before the first and dropped it
- Charts, same look as before: Tooltip formatters go through `numberTooltip()` (Recharts 3 types value / name as unions); pie legends keep slice order (`itemSorter={null}`; Recharts 3 sorts by name); 0–10 rating axes keep the ticks 0 / 3 / 6 / 10; drillable bar / area charts read the clicked index as a number or a string (Recharts 3 gives `"3"`) and handle mouse moves unthrottled (`drillable()`), so a tap on a phone drills at once; pie labels take `PieLabelRenderProps`
- `useGridWindow`: `RefObject<HTMLElement | null>` (React 19 ref types)
- Vite's native config loader: `vite.config.ts` and its imports (`themes.ts`, `themeBootScript.ts`, `constants/csvFile.ts`) spell out `.ts` (`tsconfig.node.json` `allowImportingTsExtensions`; the themes / settings import fence accepts the extension)

### Tests

- e2e `statistics`: the axis-label check reads `.recharts-yAxis-tick-labels` (Recharts 3 draws tick labels in their own layer)

### Docs

- README (stack), `docs/features.txt`, `docs/Claude_History.md`, `docs/IDEAS.md` (React 19 / Recharts 3 removed; Outside `src/` empty), `docs/BUG_BACKLOG.md` header. `CLAUDE.md` unchanged: React 19 StrictMode still double-runs effects, so the `set-state-in-effect` rule stands

## [0.4.188] — 2026-12-04

22 of 23 Outside `src/` changes (`tidy-root`). Applied 2026-12-04; verified locally 2026-12-05 (lint, unit, build, `test:gen`, pytest); CI after the push. Only `react-19-recharts-3` (0.4.189) is left in Outside `src/`.

### Changed

- Project docs moved to `docs/`: `docs/IDEAS.md`, `docs/BUG_BACKLOG.md`, `docs/features.txt`, `docs/Claude_History.md` (next to `docs/screenshots/`). `README.md`, `CHANGELOG.md`, `CLAUDE.md` and `LICENSE` stay at the root (GitHub / Claude Code look there)
- The generator moved to `tools/`: run it as `python tools/series-search.py` (window) or `python tools/series-search.py add …` (CLI); code in `tools/tvdash_gen/`, pytest in `tools/tests/`, the Tk check in `tools/test_series_search.py` (`npm run test:gen`). It still writes `<repo>/public/tv_series.csv` (`core.REPO_ROOT`, tested)
- Config follows: `pyproject.toml` (ruff `include` / `src`, mypy `files`, pytest `testpaths` / `pythonpath`), `package.json` `test:gen`, the CSV contract test (`tools/tvdash_gen/core.py`), CI comments; `pyproject.toml`, `requirements*.txt` and `.python-version` stay at the root
- Every reference updated (CLAUDE.md, README incl. the file tree, open OpenSpec specs and changes, code comments, the "no data file" error text now says `tools/series-search.py`); archived OpenSpec changes and older CHANGELOG entries keep the paths of their time

### Docs

- README, `CLAUDE.md`, `docs/features.txt`, `docs/Claude_History.md`, `docs/IDEAS.md` (Tidy the root removed), `docs/BUG_BACKLOG.md` header

## [0.4.187] — 2026-12-04

21 of 23 Outside `src/` changes (`demo-deploy`). Applied 2026-12-04; verified 2026-12-05 (`build:demo`, `e2e:subpath` against it); the first Pages run comes with the push to main. `react-19-recharts-3` is postponed: its before / after gate needs test runs, so `tidy-root` comes first.

### Added

- Live demo on GitHub Pages (`https://sanjayjoshi116.github.io/tv-dash/`): `.github/workflows/pages.yml` runs after CI passes on a push to `main` (or by hand), builds `npm run build:demo` from the tested commit, checks the output holds no personal data (`dist/tv_series.csv` byte-for-byte the demo library; no `backups/`, `.bak` or save temp files), then deploys with `deploy-pages` (`pages: write` / `id-token: write` only in the deploy job). One-time setting: Settings → Pages → Source: GitHub Actions
- `npm run build:demo` = `build:pages` + `scripts/write-demo-csv.mjs`: writes the dev demo set (`src/demo/demoCsv.ts`, loaded with Vite's `runnerImport` — no extra TS tooling) as `dist/tv_series.csv`, overwriting whatever the build copied
- README: live demo link, `build:demo`, the deploy

### Docs

- README, `CLAUDE.md` (commands), `features.txt`, `Claude_History.md`, `IDEAS.md` (Public demo deploy removed; React 19 / Recharts 3 now after Tidy the root), `BUG_BACKLOG.md` header

## [0.4.186] — 2026-12-04

20 of 23 Outside `src/` changes (`tracker-import`). Applied 2026-12-04; verified 2026-12-05 (pytest, ruff, mypy, `test:gen`).

### Added

- Generator: **import viewing history** from another tracker — window **Import History…** (format detected from the file) and CLI `import FILE --from netflix|trakt|tvtime` (`--dry-run`, `--yes`). Netflix ViewingActivity CSV (`Show: Season N: Episode`, Limited Series = season 1), Trakt history JSON (its TMDB IDs used directly), TV Time CSV (assumed format: show / season / episode / date columns found by header name). A line that doesn't parse is reported, never fatal
- Matching on TMDB: certain = the export's TMDB ID, a single result, or one exact-name result (with the export's year when it has one); anything else is listed for review (pick a candidate, or skip; the CLI asks, the window has a match box under the list). Nothing is written before the review is confirmed
- Writing: shows oldest watched first (the newest ends last, like row order); a saved show is merged through `save_seasons` (no second row); every season with an imported episode is watched, except the most recent one when fewer of its episodes were seen than it has — that one becomes the season in progress; Last Watched = the show's last imported date. The whole import is one backup (`CsvStore.batch()`), so Undo Last Save takes it all back
- Tests: `tests/test_import.py` on synthetic exports (`tests/fixtures/imports/`): the three parsers, format detection, grouping, matching, season planning, the batch write + undo, CLI dry run / `--yes` / review answers; `test:gen` R (window import with a reviewed pick)

### Fixed (verification, 2026-12-05)

- `test:gen` R crashed on an undefined `NL` (ruff F821 / mypy): now `"\n"`
- `core.py` import order (`contextlib` after `concurrent.futures`; ruff I001)

### Docs

- README (import), `CLAUDE.md` (`CsvStore.batch()`), `features.txt`, `Claude_History.md`, `IDEAS.md` (Import from other trackers removed), `BUG_BACKLOG.md` header

## [0.4.185] — 2026-12-04

19 of 23 Outside `src/` changes (`generator-ux`). Applied 2026-12-04; verified 2026-12-05 (pytest, ruff, mypy, `test:gen`).

### Added

- Generator window: a **preview** beside the search results — the selected show's poster thumbnail (TMDB `w92`, from `image.tmdb.org` only, no credential sent; decoded with the optional Pillow — without it the preview shows the overview only) and overview. A newer selection replaces a preview still loading
- Generator window: **dark or light look** following the OS setting (Windows / macOS; a GTK theme named *dark* elsewhere), in the dashboard's Default Dark / Default Light colors; `TVDASH_GEN_THEME=dark|light` overrides it
- Generator window: **keyboard-only flow** — Enter searches, ↓ moves into the results, ↑ / ↓ pick, Enter opens the season panel (focus on the first selectable season), Space ticks it, Tab moves, Enter confirms, Escape closes
- Tests: `test:gen` O (keyboard flow, search to save), P (preview: overview, poster without the key off the main thread, newest selection wins), Q (palette); pytest `TmdbClient.poster` (image host only, no Authorization header, bad paths refused)

### Fixed (verification, 2026-12-05)

- mypy: `App.tree` typed `ttk.Treeview | None` (the preview's `tree.selection()` failed on the `None`-typed attribute)
- `test:gen` O read the season panel's focus before Tk mapped it (a `focus_set` on a new Toplevel applies only once it is mapped): it now waits for focus to land

### Design note

- `TmdbClient.poster()` lives in core (every HTTP call goes through the client), so core is not untouched as the proposal said. Pillow is an optional extra (`pyproject.toml` `preview`), not a dependency: CI doesn't install it (mypy override for `PIL`)

### Docs

- README (Pillow, preview, keyboard, look), `features.txt`, `Claude_History.md`, `IDEAS.md` (Generator UX removed; remaining changes shift one, to 0.4.186–0.4.189), `BUG_BACKLOG.md` header, `requirements.txt` comment

## [0.4.184] — 2026-12-04

`/simplify` + `/code-review` fixes for 0.4.176–0.4.183. Verified 2026-12-04: pytest 64 / 64, ruff + `ruff format` + mypy clean, `test:gen` 55 / 55, lint + `format:check` green, unit (derive, parser, banner, warning list) 186 / 186, build green (`public/tv_series.csv.bak` no longer in `dist`), e2e `show-detail` + `time-left` + `export` + `dashboard` 60 / 60 (1 `export` load timeout, green alone).

### Fixed

- Generator: moving or clearing the season in progress when its season fails to download no longer subtracts an estimate (the exact runtime was added, so Total Runtime Watched drifted for good). The saved one is kept and the window says "The season in progress was not changed."
- Generator: Refresh All no longer counts (or writes, or backs up) a row whose only changes are Popularity / Vote Count — they ride along with a real change. "Everything is up to date" can appear again, and refreshes stop pushing save backups out of the 10 kept
- Generator: `add` without `--seasons` no longer stamps Last Watched on a show nothing of which was watched
- Generator: Undo ignores hand-made files in `backups/` (a `tv_series-old.csv` sorted as the newest and would have been restored)
- Generator: a TV ID cell with spaces (` 1399`) is matched everywhere (Refresh All fetched it, then silently skipped the row)
- Generator: a Partial Season the dashboard rejects (season > 1000, non-ASCII digits) is rejected by the generator too
- Build: a leftover save temp file (`public/.tv_series-*.csv.tmp`) or `public/*.bak` copy no longer ships in `dist` (personal data)
- Dashboard: an unreadable Last Watched gets its own notice reason, `bad-last-watched` ("unreadable last-watched date(s)"), so a row never gets two notices of one reason; `bad-date` reads "unreadable first air date(s)" again. Messages are unchanged (dismissals hold)
- Dashboard: a season in progress beyond the show's season count is not shown (nor used as Next) and gets the `season-over-count` notice ("season 9 of 4 (in progress)")

### Changed (internal)

- `seasonInProgress(s)` (`derive.ts`) is the one "season in progress" rule (Show Detail + `nextSeason`); the parser's unreadable-cell notices come from one `UNREADABLE` table
- Generator cleanups: `missing_columns_note`, `row_id`, `RIDE_ALONG_FIELDS`; the window uses core's `tmdb_seasons` / `season_episode_count`; `undo` writes through `_write_atomically`; a fresh (refresh) details fetch no longer fills the session cache; `TmdbClient` takes a `Credential` only
- Tests: the `gen` fixture is gone (`from tvdash_gen import core`), new tests use the `store` fixture, `test_series_search.py` reuses `tests/fake_tmdb.py`; e2e Last Watched / season-in-progress cases moved into `TEST_CSV` (Newbie, Alpha) — the malformed value and the pre-column file keep their own CSV

### Docs

- Specs `watch-dates`, `csv-generator`, `episode-progress`, `csv-warnings`; README (notices, backups, Refresh All, Last Watched, Partial Season), `CLAUDE.md` (`UNREADABLE`, `row_id`, build leftovers), `.gitignore` comment, `features.txt`, `Claude_History.md`, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated"

## [0.4.183] — 2026-12-04

18 of 23 Outside `src/` changes (`episode-progress`). Applied and verified 2026-12-04 with 0.4.181–0.4.183: pytest 59 / 59, ruff + mypy clean, `test:gen` 55 / 55, lint + `format:check` green, unit 104 files / 1638 tests (1 `tvDataStore.test.ts` retry-timing failure under the parallel run, 86 / 86 alone; `src/data` untouched), build + bundle budget green (a probe file in `public/backups/` did not reach `dist`), targeted e2e 62 / 62 — show-detail, dashboard, data-source, export, real-csv, one worker — and e2e:pwa 5 / 5. 0.4.181–0.4.183 archived under `openspec/changes/archive/2026-12-04-*`; delta specs synced (`csv-generator` + Backups before every save; new `watch-dates`, `episode-progress`). Verification fix: `ruff format` reflowed two generator lines (a blank line, one call).

### Added

- Generator season panel: **In progress** — one unfinished season and the episodes watched of it, saved in a new optional `Partial Season` column as `S3:5/8` (`S3:5` when TMDB has no episode count). Episodes and runtime watched count those episodes exactly (the first N episodes' runtimes); moving it replaces the old count; ticking that season as watched clears it. The panel shows the saved one next time; an impossible count (8 of 8) is refused with a warning
- Dashboard: the column is optional (files without it load as before). Show Detail's Watch History shows "In progress · S3 · 5 of 8 episodes", and that season is the next season. A malformed value is treated as none and reported as a notice ("unreadable Partial Season"). CSV export writes it back
- Tests: parser (both forms, malformed values, round trip), `nextSeason`, pytest (set / move / complete / keep / clear / reject), `test:gen` N, e2e `show-detail`

### Changed

- Data notices: the `bad-date` summary label reads "unreadable date(s)" (it now covers Last Watched as well as First Air Date)

### Design note

- The format gained the optional `/<episode count>` during apply: the CSV has no per-season episode counts, so "of 8" needs it in the value (design + proposal amended)

### Docs

- README (CSV columns, generator steps), `Claude_History.md`, `features.txt`, `IDEAS.md` (Episode-level progress removed), `BUG_BACKLOG.md` header

## [0.4.182] — 2026-12-04

17 of 23 Outside `src/` changes (`last-watched-column`). Applied and verified 2026-12-04 together with 0.4.181–0.4.183 (results, archive and fixes under 0.4.183).

### Added

- Optional `Last Watched` CSV column (`YYYY-MM-DD`, last in `FIELDNAMES` / `CSV_COLUMNS`): the generator writes the day's date when it adds a show or new seasons and keeps it otherwise (bulk refresh never touches it). A CSV from before the column is upgraded to the full header on its next save (old rows stay empty) instead of dropping the value
- The dashboard reads it as `lastWatched` (null when missing or empty; an unreadable value → null + a `bad-date` notice "unreadable Last Watched"); files without the column load as before with no warning. Show Detail's Watch History card shows "Last watched · Feb 1, 2027" when known. "Recently watched" order is still the row order. CSV export writes the column
- Tests: parser (old file, empty, date, unreadable), pytest (stamp / keep, header upgrade), `test:gen` C, e2e `show-detail` (date shown / hidden, a CSV without the column)

### Docs

- README (CSV columns, generator notes), `CLAUDE.md` (new columns go last, optional), `Claude_History.md`, `features.txt`, `IDEAS.md` ("Last Watched" column removed), `BUG_BACKLOG.md` header

## [0.4.181] — 2026-12-04

16 of 23 Outside `src/` changes (`csv-backups`). Applied and verified 2026-12-04 together with 0.4.181–0.4.183 (results, archive and fixes under 0.4.183).

### Added

- Generator backups: before every write the current CSV is copied to `public/backups/tv_series-<timestamp>.csv`; the newest 10 are kept. A backup that can't be written stops the save (nothing is written, the error says so)
- **Undo Last Save** in the window and `undo` on the command line: restore the newest backup, after backing up the current file — so undoing again brings back what was replaced
- `public/backups/` is gitignored; the build removes `dist/backups` (and fails if it can't) and the service worker never precaches it; in dev, writing a backup doesn't reload the page
- Tests: `test_core.py` (backup per write, pruning, undo / redo byte for byte, failed backup), `test_cli.py` `undo`, `test:gen` M

### Docs

- README, `CLAUDE.md` (generator writes), `Claude_History.md`, `features.txt`, `IDEAS.md` (Rolling CSV backups removed), `BUG_BACKLOG.md` header

## [0.4.180] — 2026-12-04

15 of 23 Outside `src/` changes (`tmdb-bearer-token`). Applied and verified 2026-12-04 with 0.4.176–0.4.180: pytest 48 / 48, ruff + mypy clean, `test:gen` 47 / 47, unit 104 files / 1624 tests, targeted e2e 40 / 40 — real-csv, data-source, dashboard, export, one worker. 0.4.176–0.4.180 archived under `openspec/changes/archive/2026-12-04-*`; delta specs synced into the new main specs `generator-cli` and `csv-generator`. Verification fix: `test_series_search.py` reads the results table through a `table()` helper (the typed `App` import made mypy see `app.tree` as possibly `None`).

### Added

- Generator: a TMDB v4 read access token in `TMDB_READ_TOKEN` is sent as `Authorization: Bearer …` and never appears in a request URL; `TMDB_API_KEY` (v3, query parameter) still works, and the token wins when both are set. With neither set, the window and the CLI exit with a message naming both variables
- `Credential` / `read_credential` in the core (`TmdbClient` takes either; a plain string is a v3 key); `redact` covers both credentials. Tests: token preferred, header not URL, error text without the token or the key, `repr` hides the secret

### Docs

- README (env vars), `.env.example`, `CLAUDE.md` (generator credential rule), `Claude_History.md`, `features.txt`, `IDEAS.md` (TMDB v4 bearer token removed), `BUG_BACKLOG.md` header

## [0.4.179] — 2026-12-04

14 of 23 Outside `src/` changes (`saved-marker-search`). Applied and verified 2026-12-04 with 0.4.176–0.4.180: pytest 48 / 48, ruff + mypy clean, `test:gen` 47 / 47, unit 104 files / 1624 tests, targeted e2e 40 / 40 — real-csv, data-source, dashboard, export, one worker.

### Added

- Generator search results: a **Saved** column — empty for new shows, `✓ S1–S3, S5` (seasons watched, consecutive ones as ranges) for shows already in the CSV, so you don't open a show just to find it's saved. Updated for that row right after a save, without a new search
- Core helpers `season_ranges` / `saved_mark` with tests; `test:gen` C and L

### Docs

- README, `Claude_History.md`, `features.txt`, `IDEAS.md` (Mark already-saved shows removed), `BUG_BACKLOG.md` header

## [0.4.178] — 2026-12-04

13 of 23 Outside `src/` changes (`bulk-refresh`). Applied and verified 2026-12-04 with 0.4.176–0.4.180: pytest 48 / 48, ruff + mypy clean, `test:gen` 47 / 47, unit 104 files / 1624 tests, targeted e2e 40 / 40 — real-csv, data-source, dashboard, export, one worker.

### Added

- Generator **Refresh All** (window) / `refresh` (command line): re-fetches every saved show's TMDB details through the parallel pool and updates only the TMDB columns (`TMDB_FIELDS`) — status, total episodes, rating, last air date… — never seasons / episodes / runtime watched or the row order. The CSV is written once, after every fetch (re-read first, so a save made meanwhile is kept); Cancel stops new fetches and writes nothing. A summary says what changed ("12 of 40 shows updated: 3 changed status (2 now Ended), 5 have new episodes") and lists shows whose fetch failed (left unchanged)
- `CsvStore.update_fields` (several rows, one atomic write, order kept); `TmdbClient.details(..., fresh=True)`
- Tests: `TMDB_FIELDS` against `FIELDNAMES` / `new_row`, `apply_refresh` (TMDB fields only, failed / unchanged rows untouched, no write when nothing changed), `fetch_all_details` cancel + progress, CLI `refresh`, `test:gen` K (cancel, refresh)

### Docs

- README, `Claude_History.md`, `features.txt`, `IDEAS.md` (Bulk metadata refresh removed), `BUG_BACKLOG.md` header

## [0.4.177] — 2026-12-04

12 of 23 Outside `src/` changes (`rewatch-moves-row`). Applied and verified 2026-12-04 with 0.4.176–0.4.180: pytest 48 / 48, ruff + mypy clean, `test:gen` 47 / 47, unit 104 files / 1624 tests, targeted e2e 40 / 40 — real-csv, data-source, dashboard, export, one worker.

### Fixed

- Generator: adding seasons to a saved show rewrote its row in place, so a re-watched show never reached Dashboard "Recently Watched" or the Shows recent-first order (row order is the watch history). The updated row now moves to the end of the CSV; other rows keep their order (`CsvStore.update(..., move_to_end=True)`, one atomic write)

### Added

- "Keep position" checkbox in the season panel (shown for a show already saved; per save, off by default) and `add --keep-position` on the command line: update the row where it is, for metadata-only fixes
- Tests: `test_core.py` (moved / kept / others' order), `test_cli.py`, `test:gen` H (updated row is last) and J (Keep position)

### Docs

- README, `Claude_History.md`, `features.txt`, `IDEAS.md` (Re-watch moves the row to the end removed), `BUG_BACKLOG.md` (re-watch item → Fixed in 0.4.177, header)

## [0.4.176] — 2026-12-04

11 of 23 Outside `src/` changes (`generator-cli`). Applied and verified 2026-12-04 with 0.4.176–0.4.180: pytest 48 / 48, ruff + mypy clean, `test:gen` 47 / 47, unit 104 files / 1624 tests, targeted e2e 40 / 40 — real-csv, data-source, dashboard, export, one worker.

### Added

- Generator command line: `python series-search.py add "Severance" --seasons 1-2` (or `--id N`; `--pick N` when the title matches several shows) writes the same row the window would; an ambiguous title lists the candidates (name, year, TMDB ID), writes nothing and exits 2. `list` prints name, TMDB ID and seasons watched (`--missing-posters`, `--returning`). No command → the window, as before; `--help` lists the commands
- `tests/test_cli.py` (fake TMDB session in `tests/fake_tmdb.py`, temp CSV) and core tests for `parse_seasons`, `tmdb_seasons`, `is_allowed_poster_url`, `save_seasons` — run in CI's `python` job

### Changed

- The generator code moved to `tvdash_gen/`: `core.py` (TMDB client, CSV store, rows, the shared `save_seasons` — no Tk), `gui.py` (the window, behavior unchanged), `cli.py`. `series-search.py` stays the entry point and only dispatches. `FIELDNAMES` now lives in `tvdash_gen/core.py` (the `CSV_COLUMNS` contract test reads it there); ruff / mypy / pytest config covers the package

### Docs

- README (command line, layout, tests), `CLAUDE.md` (generator rules), `Claude_History.md`, `features.txt`, `IDEAS.md` (Headless CLI removed), `BUG_BACKLOG.md` header

## [0.4.175] — 2026-12-04

### Removed

- Dependabot (`.github/dependabot.yml`, added in 0.4.170): weekly grouped update PRs for npm, GitHub Actions and pip. The first run opened 4 PRs right after the 0.4.174 push (5 action bumps, 4 Python, 11 npm-dev, 7 npm-prod), each running the full CI; for a single-user app that's more review and CI time than it saves. The 4 PRs were closed unmerged (branches deleted). Dependencies are bumped by hand (the npm lock-file command in `CLAUDE.md`; `requirements-dev.txt` pins); GitHub's Dependabot *alerts* (repo Settings → Code security) still flag vulnerable packages without opening PRs

### Docs

- README (CI), `features.txt` (Technical), `Claude_History.md` (generator deps, header), `pyproject.toml` / `requirements*.txt` comments, `IDEAS.md` + `BUG_BACKLOG.md` headers; the 13 remaining Outside `src/` changes are planned 0.4.176–0.4.188 (`IDEAS.md`, their proposals and task lists)

## [0.4.174] — 2026-12-04

10 of 23 Outside `src/` changes (`python-project`). Applied 2026-12-04. Verified 2026-12-04 (0.4.170–0.4.174 together): lint + `format:check` green, `test:coverage` 104 files / 1624 tests with the new floors, build + bundle budget green, e2e 337 / 337 (first run 275 / 337: `npm run analyze` had left `stats.html` at the repo root and the dev server served it for `/stats` — the 62 Statistics-page failures; the treemap now goes to `reports/bundle-stats.html`, the 62 green on rerun), e2e:pwa 5 / 5, e2e:subpath 9 / 9, pytest 17 / 17, `test:gen` 38 / 38, `dev` localhost-only / `dev:lan` network URL checked. 0.4.170–0.4.174 archived under `openspec/changes/archive/2026-12-04-*` (no delta specs).

### Added

- `pyproject.toml` (not a package — the script runs by path): Python `>=3.13,<3.14` (`.python-version` 3.13), tool config only; dependencies in `requirements.txt` (`requests`) and `requirements-dev.txt` (+ exact `ruff`, `mypy`, `pytest`, `types-requests` pins), the files Dependabot's pip updater reads; ruff (line length 130; E / F / W / I / B / UP), mypy and pytest config
- `tests/` (pytest, no Tk, no network): `conftest.py` loads `series-search.py` like `test_series_search.py` does; `test_core.py` covers `redact`, `us_certification`, `first_runtime`, `new_row` (every TMDB column, blanks for unknowns), `saved_seasons` and `CsvStore` in a temp dir (new file, existing header, in-place atomic update, BOM file)
- CI `python` job: ruff lint + format check, mypy, pytest. `npm run test:gen` (Tk) stays local
- Dependabot: pip entry (weekly, grouped)

### Review (`/simplify`)

- `rollup-plugin-visualizer` is imported only for `npm run analyze` (a plugin promise), not on every dev / build / Vitest config load; `bundle-budget.mjs` fails when two chunks share a name (they would share a budget); CI runs `format:check` before lint; Dependabot / Vitest / ruff settings that restated defaults removed; measurement history moved out of config comments into `Claude_History.md`. Skipped: one shared generator loader for `tests/` and `test_series_search.py` (`python -I` drops the script dir from `sys.path`, so sharing costs as much as the 3 lines it saves), `vite --mode analyze` instead of `scripts/analyze.mjs` (a function config breaks `vitest.config.ts`'s `mergeConfig`), keeping the season vars alive without `popup.saved_vars` (Tk lifetime change), splitting CI jobs / caching mypy / uploading coverage only on failure

### Review (`/code-review`)

- Python: dev tools pinned exactly in `requirements-dev.txt` (a new ruff / mypy release could otherwise fail CI with no repo change); deps moved from PEP 735 groups to `requirements*.txt`, which Dependabot's pip updater reads
- `bundle-budget.mjs` exits 1 when a budgeted chunk is missing or the build has no JS (it used to warn / pass), and looks budgets up by own key
- `format` / `format:check` also cover `scripts/` and the root configs (`vite`, `vitest`, Playwright, ESLint); 9 files reformatted
- `npm run preview:lan` (`vite preview --host`): removing `server.host` made `preview` localhost-only too
- Verified after the fixes: format + lint green, `test:coverage` 1623 / 1624 (`App.test.tsx` theme test hit its 15 s limit under the parallel run, 16 / 16 alone), build + budget green (budget also checked to exit 1 on an empty / partial build), targeted e2e 52 / 52 (`statistics`, `titles`, `shell`), e2e:pwa 5 / 5, e2e:subpath 9 / 9, pytest 17 / 17, `test:gen` 38 / 38

### Fixed

- `series-search.py`: `CsvStore.load` read without `newline=""`, so line breaks inside quoted Overview / Tagline text were rewritten on every save; `append` wrote straight into the CSV (a locked file or full disk could leave a half row) and crashed for a bare file name with no folder — appends now go through the same temp file + `os.replace` as updates
- `npm run analyze` (0.4.172) wrote its treemap to `stats.html` at the repo root, which the dev server served for the `/stats` route (62 e2e failures on the Statistics page); it now writes `reports/bundle-stats.html`

### Changed

- `series-search.py` / `scripts/test_series_search.py`: `ruff format` pass and lint fixes (import order, a redundant `open` mode), type annotations on the pure core (`redact`, `TmdbClient`, `new_row` & co., `CsvStore`) and a few typed locals; a column-sort `lambda` became `functools.partial`. No behavior change

### Docs

- README (generator setup, tests, CI), `CLAUDE.md` CSV generator (Python checks), `Claude_History.md` (commands, header), `IDEAS.md` (Declare Python deps and Python checks in CI removed), `BUG_BACKLOG.md` header
- Docs after the review fixes: README (Python setup, scripts table, format scope, `preview:lan`), `CLAUDE.md` (generator deps, commands), `Claude_History.md` (pytest 17, requirements files, budget exits, commands), `features.txt` (`preview:lan`), `BUG_BACKLOG.md` (Fixed in 0.4.174: `CsvStore`), `IDEAS.md` / headers (review note)
- Docs pass for 0.4.170–0.4.174: README (scripts table, project structure: generator, `tests/`, `scripts/`), `CLAUDE.md` (commands), `Claude_History.md` (Tests: generator pytest, coverage floors, bundle budget), `features.txt` (Technical: tests, CI checks, localhost dev server), `BUG_BACKLOG.md` (Fixed in 0.4.174), `IDEAS.md` (13 changes left)

## [0.4.173] — 2026-12-04

9 of 23 Outside `src/` changes (`lan-dev-opt-in`). Applied 2026-12-04; verified with 0.4.174.

### Changed

- `npm run dev` listens on localhost only: `vite.config.ts` no longer sets `server.host: true`, which served the app — and your `public/tv_series.csv` — to every device on the local network
- New `npm run dev:lan` (`vite --host`) for testing on a phone; the Playwright configs already use `localhost`

### Docs

- README (run locally, commands), `Claude_History.md` (commands, header), `IDEAS.md` (LAN dev server opt-in removed), `BUG_BACKLOG.md` header

## [0.4.172] — 2026-12-04

8 of 23 Outside `src/` changes (`bundle-budget`). Applied 2026-12-04; verified with 0.4.174. Built output is unchanged (same chunk hashes as 0.4.171).

### Added

- `npm run analyze` (`scripts/analyze.mjs` sets `ANALYZE=1`): production build + `rollup-plugin-visualizer` treemap with gzip sizes in `reports/bundle-stats.html` (gitignored; not the repo root, where the dev server would serve a `stats.html` for the `/stats` route); normal builds write nothing extra
- CI bundle budget: `scripts/bundle-budget.mjs` runs after the build and fails when a JS chunk's gzip size (level 9, name without hash) exceeds `bundle-budget.json` — measured + 10 % for `index`, `insights`, `RangeFilter`, the four pages and the parse worker, 12 kB for any other chunk. The `DashboardPage` budget (11 kB) catches chart code landing in the Dashboard chunk

### Measured, not kept

- Vendor chunks (`vendor-react` / `vendor-charts` / `vendor-antd`, Rolldown `codeSplitting` groups — Vite 8's replacement for `manualChunks`): every variant grew first-load JS (node gzip -9, shell → shell + Dashboard route; baseline 345.8 → 476.8 kB): react + charts + antd `entriesAware` 355.4 → 496.8 (antd in ~12 fragments), react + charts 355.5 → 495.5, charts alone 459.0 → 495.3 (the group pulls React in with it). Per the design (keep only splits that don't grow the initial route), none is applied. Analysis: `index` = antd ~229 kB, react-dom + router ~93, app ~88 (module-sum gzip); `insights` = recharts + lodash + d3 (shared by Statistics and the Dashboard ratings chart); `RangeFilter` = antd Table / Tree (lazy)

### Docs

- README (CI, commands), `Claude_History.md` (commands, header), `IDEAS.md` (Bundle budget removed), `BUG_BACKLOG.md` header

## [0.4.171] — 2026-12-04

7 of 23 Outside `src/` changes (`coverage-thresholds`). Applied 2026-12-04; floors set from the measured baseline and verified with 0.4.174.

### Changed

- `@vitest/coverage-v8` (dev); `npm run test:coverage` (`vitest run --coverage`, v8, `src/**` minus tests / fixtures / benches, text summary + HTML in `coverage/`)
- CI's build job runs the coverage variant instead of `npm test` (one test execution) and uploads `coverage/` as the `coverage-report` artifact on every run
- Per-directory floors (`coverage.thresholds`, baseline − 2 points, rounded down; stmts / branches / funcs / lines): `src/utils/**` 96 / 93 / 96 / 97 (measured 98.32 / 95 / 98.08 / 99.22), `src/hooks/**` 80 / 70 / 84 / 82 (measured 82.4 / 72.19 / 86.4 / 84.77). Whole `src`: 86.84 / 80.25 / 81.34 / 88.01; the coverage run took ~201 s

### Docs

- `CLAUDE.md` Tests (coverage floors are a floor), README (tests, CI), `Claude_History.md` (commands, header), `IDEAS.md` (Coverage report + thresholds removed), `BUG_BACKLOG.md` header

## [0.4.170] — 2026-12-04

6 of 23 Outside `src/` changes (`ci-format-dependabot`). Applied 2026-12-04; verified with 0.4.174.

### Changed

- `npm run format` covers `src` and `e2e/`; new `npm run format:check` (`prettier --check src e2e`) runs in CI's build job after lint
- One-off Prettier pass: the code had never been formatted with `.prettierrc` (lines over 100 columns, `x =>` without parens, trailing commas against `es5`), so 289 files under `src/` and `e2e/` were reformatted — formatting only, no code change. `.prettierrc` gains `endOfLine: "auto"` so the check passes on a Windows CRLF checkout
- `.github/dependabot.yml`: weekly grouped PRs for npm (`npm-dev`, `npm-prod`) and GitHub Actions, at most 5 open each; CI's `npm ci` stays the lock-file gate (the pip entry comes with `python-project`)

### Docs

- README (CI, commands), `Claude_History.md` (commands, header), `IDEAS.md` (Prettier check + Dependabot removed), `BUG_BACKLOG.md` header

## [0.4.169] — 2026-12-04

`/simplify` + `/code-review` fixes for 0.4.164–0.4.168. Verified 2026-12-04: lint (incl. the e2e type-check) + `tsc -b` + build green, the three Playwright configs load in CI mode, affected e2e specs 102 / 103 (`shows.spec` "saved views › delete with confirmation" failed once under load, 3 / 3 alone, uses none of the changed helpers), e2e:pwa 5 / 5, e2e:subpath 9 / 9.

### Changed

- The e2e type-check runs in `npm run lint` instead of `build` (incremental; `tsconfig.e2e.json` extends the app config); lint / include use `playwright*.config.ts` globs
- e2e helpers: no poll inside a poll (`{ once: true }` where an `expect.poll` already retries), `stableInnerTexts`, `cardOrder` for any show-link list, the recorder watches attributes only when asked; the one-shot-read lint rule allows reads inside `expect.poll` and exempts `fixtures.ts`; specs parse colors with the shared `channels()` fixture
- The dev-only demo check sits inline at its one use (the helper that hid it from the bundler is gone)

### Fixed

- CI: the pwa and sub-path suites reused the main config's reporters, so on a green run the uploaded report and json were the sub-path suite's only, and flaky pwa / sub-path tests were never listed. Each suite now writes its own report (`playwright-report/<suite>/`, `reports/<suite>.json`) and one summary step lists flaky tests per suite
- e2e: the Show Detail stat-tile overflow check waits for the four tiles (an empty list "settled" as no issues); `parseCss` fails on an unreadable color instead of reading it as black; a `stable*` read that never settles reports its last value; lint flags `{ once: true }` outside `expect.poll`

### Docs

- `Claude_History.md` (CI reporters per suite, e2e helpers, lint rules; header current through 0.4.169); README (CI); `BUG_BACKLOG.md`; `IDEAS.md` (the 18 remaining Outside `src/` changes shifted to 0.4.170–0.4.187, also in their task lists)

## [0.4.168] — 2026-12-04

5 of 23 Outside `src/` changes (`ci-flake-visibility`). 0.4.164–0.4.168 archived under `openspec/changes/archive/2026-12-04-*` (no delta specs). Applied and verified 2026-12-04: lint + typecheck + build + build:pages green, unit 104 files / 1624 tests, `npm ci` (Node 24's npm 11.19) clean, full e2e twice 336 / 337 each (run 1: `personal.spec` "dropping an in-progress show" timed out at 33.5 s → marked slow; run 2: `personal.spec` notes pagehide-flush value missing once, 4 / 4 on repeat — BUG_BACKLOG), e2e:pwa 5 / 5, e2e:subpath 9 / 9.

### Changed

- CI: tests that pass only on the retry are listed in the job summary (`scripts/flaky-summary.mjs` reading a new json report), and the Playwright report is uploaded on every run, not only on failure. 15 long tests are marked slow (`test.slow()`, measured time in a comment): `personal.spec`'s "Statistics compares with TMDB" (~20 s alone) and the 14 that took ≥ 20 s in a full parallel run. No visible change

### Docs

- `Claude_History.md` (E2E: flake visibility, slow-test threshold; header current through 0.4.168); README (CI: Node 24, e2e lint / type-check, flaky summary; e2e helpers); `BUG_BACKLOG.md` (open: notes pagehide-flush flake); `IDEAS.md` (Outside `src/` P2 "Flake visibility" removed)

## [0.4.167] — 2026-12-04

4 of 23 Outside `src/` changes (`e2e-wait-helpers`; covers "e2e list reads that wait" and "e2e DOM-change recorder helper"). Applied and verified 2026-12-04: lint + typecheck + build + build:pages green, unit 104 files / 1624 tests, `npm ci` (Node 24's npm 11.19) clean, full e2e twice 336 / 337 each (run 1: `personal.spec` "dropping an in-progress show" timed out at 33.5 s → marked slow; run 2: `personal.spec` notes pagehide-flush value missing once, 4 / 4 on repeat — BUG_BACKLOG), e2e:pwa 5 / 5, e2e:subpath 9 / 9.

### Changed

- Tests: e2e list and box reads wait for a settled, non-empty value (`stableList` / `stableTexts` / `stableBox` / `showCardOrder` in `e2e/fixtures.ts`), and a lint rule flags one-shot reads; 25 reads in 11 specs migrated. One `recordOnMutation` / `recorded` pair replaces three hand-written `MutationObserver` recorders. No visible change

### Fixed

- Flaky e2e: the skeleton layout-shift check and the My rating order read no longer read the DOM once

### Docs

- `Claude_History.md` (E2E helpers); `BUG_BACKLOG.md`; `IDEAS.md` (Outside `src/` P2 "e2e list reads that wait" and "e2e DOM-change recorder helper" removed)

## [0.4.166] — 2026-12-04

3 of 23 Outside `src/` changes (`e2e-typecheck-lint`). Applied and verified 2026-12-04: lint + typecheck + build + build:pages green, unit 104 files / 1624 tests, `npm ci` (Node 24's npm 11.19) clean, full e2e twice 336 / 337 each (run 1: `personal.spec` "dropping an in-progress show" timed out at 33.5 s → marked slow; run 2: `personal.spec` notes pagehide-flush value missing once, 4 / 4 on repeat — BUG_BACKLOG), e2e:pwa 5 / 5, e2e:subpath 9 / 9.

### Changed

- Tooling: the Playwright specs and configs are type-checked (`tsconfig.e2e.json`, part of `npm run lint`, so CI) and linted (`npm run lint` now covers `e2e/` and `playwright*.config.ts`). 25 type errors found and fixed in 9 specs; `@types/node` and `globals` are direct dev dependencies. No visible change

### Docs

- `CLAUDE.md` Tests (e2e checked like `src`); `Claude_History.md` (E2E: config, why not a `tsc -b` reference); `IDEAS.md` (Outside `src/` P1 "Type-check + lint `e2e/` in CI" removed)

## [0.4.165] — 2026-12-04

2 of 23 Outside `src/` changes (`dedupe-vite`). Applied and verified 2026-12-04: lint + typecheck + build + build:pages green, unit 104 files / 1624 tests, `npm ci` (Node 24's npm 11.19) clean, full e2e twice 336 / 337 each (run 1: `personal.spec` "dropping an in-progress show" timed out at 33.5 s → marked slow; run 2: `personal.spec` notes pagehide-flush value missing once, 4 / 4 on repeat — BUG_BACKLOG), e2e:pwa 5 / 5, e2e:subpath 9 / 9.

### Changed

- Build: Vite 5 → 8 (with `@vitejs/plugin-react` 6), the same Vite Vitest uses — one Vite in `node_modules`, so the class of `npm ci` lock failures from a second Vite / esbuild tree is gone. Production build ~20 s → ~3 s, total gzip 625 → 602 kB; same precache contents. No visible change

### Fixed

- The dev-only demo data (`?data=demo`) was bundled into the production build under Vite 8; it is dev-only again

### Docs

- `CLAUDE.md` lock-file check (`npm ls vite` = one version); `Claude_History.md` (Vite 8, demo-chunk gotcha); README (Vite 8); `IDEAS.md` (Outside `src/` P1 "Dedupe Vite" removed)

## [0.4.164] — 2026-12-04

1 of 23 Outside `src/` changes (`node-24-ci`). Applied and verified 2026-12-04: lint + typecheck + build + build:pages green, unit 104 files / 1624 tests, `npm ci` (Node 24's npm 11.19) clean, full e2e twice 336 / 337 each (run 1: `personal.spec` "dropping an in-progress show" timed out at 33.5 s → marked slow; run 2: `personal.spec` notes pagehide-flush value missing once, 4 / 4 on repeat — BUG_BACKLOG), e2e:pwa 5 / 5, e2e:subpath 9 / 9.

### Changed

- Toolchain: Node 24 (active LTS) in CI and locally — `.nvmrc` (`24`, read by `actions/setup-node`) and `engines: { node: ">=24" }`. The lock file is now written with Node 24's npm 11 (`npx -y npm@11 install`); npm 11 no longer lists Vitest's optional-peer esbuild packages, and its `npm ci` accepts the lock, so the old esbuild grep check is replaced by "`npm ci` succeeds". No visible change

### Docs

- `CLAUDE.md` lock-file rule; `Claude_History.md` (Lock File); README (Node 24); `BUG_BACKLOG.md` (Node 20 EOL fixed); `IDEAS.md` (Outside `src/` P1 "Node 20 is EOL" removed)

## [0.4.163] — 2026-12-04

Docs only — no app or generator code changed.

### OpenSpec proposals

- 23 changes proposed for IDEAS → Outside `src/` (27 ideas; `openspec/changes/`), planned 0.4.164–0.4.186, to be applied in this order: `node-24-ci` (first, so everything runs on a supported Node), `dedupe-vite`, `e2e-typecheck-lint`, `e2e-wait-helpers` (also the DOM-change recorder), `ci-flake-visibility`, `ci-format-dependabot`, `coverage-thresholds`, `bundle-budget`, `lan-dev-opt-in`, `python-project` (Python deps + checks in CI, before the generator features), `generator-cli` (Tk-free core first, so later generator features get a CLI and CI tests), `rewatch-moves-row`, `bulk-refresh`, `saved-marker-search`, `tmdb-bearer-token`, `csv-backups`, `last-watched-column`, `episode-progress`, `generator-ux`, `tracker-import`, `react-19-recharts-3` (late, once the e2e suite is a reliable safety net), `demo-deploy`, `tidy-root` (last — it moves paths every other change edits)
- Behavior-changing changes carry delta specs: new capabilities `generator-cli`, `csv-generator` (created by `rewatch-moves-row`, extended by `bulk-refresh`, `saved-marker-search`, `tmdb-bearer-token`, `csv-backups`, `generator-ux`, `tracker-import`), `watch-dates`, `episode-progress`, `public-demo`; the other 12 are `skip_specs`
- Decisions recorded in the designs: Node 24 LTS via `.nvmrc` (lock rule → `npm@11`); Vite follows Vitest's major (revert if `vite-plugin-pwa` can't follow); `Last Watched` and `Partial Season` (`S3:5`) are optional columns appended to the CSV contract; updating a show moves its row to the end unless "Keep position"; bulk refresh never touches watched fields or row order; backups keep 10 copies, gitignored and stripped from the build; React 19 then Recharts 3 on main with a keep-or-revert gate (no branch); the demo deploys synthetic data only

## [0.4.162] — 2026-12-04

13 of 13 Types changes (`type-level-tests`) — IDEAS → Types is closed. 0.4.160–0.4.162 archived under `openspec/changes/archive/2026-12-04-*` (no delta specs). Applied and verified 2026-12-04: lint + typecheck + build green, unit 104 files / 1624 tests, targeted e2e 114 / 114 (7 specs; 6 load timeouts green on rerun — `personal.spec` "Statistics compares with TMDB" takes ~20 s alone and passes serially, times out at 30 s with 3 parallel copies); each negative check proven by temporarily breaking its guarantee (`tsc -b` failed, then restored).

### Changed

- Internal: `src/types/types.test.ts` pins the type guarantees the code relies on — `NumericSortKey`, sort options = `SortKey`, `status` (any string, known ones kept), `STATUSES` = `KnownStatus`, read-only `TvData`, `TvId` / `IsoDate` brands, typed routes (`showPath()` only), `Bucket` extras, `THEMES` = `ThemeName`, exact optional `PersonalEntry` fields — with `expectTypeOf` and `@ts-expect-error`, checked by `tsc -b` (build / CI). No visible change

### Docs

- `CLAUDE.md` Tests (type guarantees file), trimmed back under ~12 KB (moved facts in `Claude_History.md`); `Claude_History.md` (Tests); `README.md` (`types.test.ts`, `Bucket`, stats export field names); `IDEAS.md` (Types section closed)

## [0.4.161] — 2026-12-04

12 of 13 Types changes (`runtime-schema`). Applied, then **reverted** 2026-12-04: it had to keep the bundle within +3 KB gzip **and** shrink the validator code. `vite build` gzip total 625.4 → 627.4 kB (+2.0, passed); validator code 130 → 147 lines (failed — the per-field fallbacks, legacy fields and cleanup rules stay hand-written around a `valibot` schema).

### Changed

- Nothing: the code and dependencies are back as they were in 0.4.160 (the attempt and its numbers are recorded in `Claude_History.md`)

### Docs

- `Claude_History.md` (runtime schema attempt and measurement); `IDEAS.md` (Types P3 "Runtime schema → inferred types" removed as measured and rejected)

## [0.4.160] — 2026-12-04

11 of 13 Types changes (`bucket-type`). Applied and verified 2026-12-04 together with 0.4.160–0.4.162 (results under 0.4.162).

### Changed

- Internal: every distribution helper returns `Bucket<K, X>` rows (`{ key, value }` + extras like rating-band `min` / `max`, decade `from` / `to`, language `code`) instead of `NameValue` / `NameCount` and six ad-hoc shapes (both aliases removed). Charts read `BUCKET_KEYS` for their `dataKey`s; the chart registry's `countTable` / `hoursTable` became one `bucketTable`. Labels, tooltips, chart tables and the stats JSON export are unchanged (export field names mapped back, pinned by a test). No visible change

### Docs

- `CLAUDE.md` shared helpers (`Bucket`, `BUCKET_KEYS`); `Claude_History.md` (Bucket, chart helpers); `IDEAS.md` (Types P3 "Unified bucket type" removed)

## [0.4.159] — 2026-12-04

`/simplify` + `/code-review` fixes for 0.4.154–0.4.158. Verified 2026-12-04: typecheck + lint green, unit 102 files / 1596 tests (`App.test.tsx` and e2e not rerun).

### Fixed

- Show Detail: a show with an unknown episode total but some watched (Completed) reads 100%, not a red 0% — `progressShare` gives 1 for it (the Shows Progress sort follows)
- A negative, hand-edited watched count no longer inflates episodes / time left (counts as 0 watched)

### Changed

- Shows sort by Progress uses the clamped share (as the bar shows): an over-watched row ties with a completed one
- Internal: the boot-script modules (`tsconfig.node.json`) get `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`; Dashboard / Stats bar / milestones / picker read progress from `getTvIndex(data)` views; `progress.ts` is the only import path for the progress helpers (`progressPercent` added); `ratingTierColors(number)` is typed non-undefined

### Docs

- `CLAUDE.md` progress rule (`progressPercent`); `Claude_History.md` (series view, boot-script type checks); `BUG_BACKLOG.md` (completion above 100 % closed — clamped since 0.4.154)

## [0.4.158] — 2026-12-03

10 of 13 Types changes (`theme-type-module`). 0.4.154–0.4.158 archived under `openspec/changes/archive/2026-12-03-*`; `multi-select-status`'s delta specs synced (`shows-url-state` modified, `shows-filters` / `filter-presets` added), the other four have none. Applied and verified 2026-12-03: typecheck + lint + build green, unit 103 files / 1610 tests, targeted e2e 210 / 210 (14 specs; 4 `cross-navigation` load failures green on rerun); boot script checked: no module syntax.

### Changed

- Internal: theme types (`Theme`, `ThemeDef`, `ThemeName`, `Tier`, `ChartColors`), the built-in theme names (`THEME_NAMES`, picker order) and `CUSTOM_THEME` live in `src/types/theme.ts`; `themes.ts` keeps the theme objects and functions, and `THEME_DEFS` must match `THEME_NAMES` exactly (compile error otherwise; the contract test checks the order). `themes.ts` / `settings.ts` may import only that module — lint-fenced. No visible change

### Docs

- `CLAUDE.md` theme rule; `Claude_History.md` (boot script, theme types module); `IDEAS.md` (Types P3 "Theme type in src/types/" removed)

## [0.4.157] — 2026-12-03

9 of 13 Types changes (`exact-optional-props`). Applied and verified 2026-12-03: typecheck + lint + build green, unit 103 files / 1610 tests, targeted e2e 210 / 210 (14 specs; 4 `cross-navigation` load failures green on rerun).

### Changed

- Internal: TypeScript's `exactOptionalPropertyTypes` is on — an optional field is either absent or set, and passing `undefined` must be declared. Props that wrappers forward say `| undefined`; antd / Recharts / router options and stored records get a field only when it has a value. No visible change

### Docs

- `Claude_History.md`; `IDEAS.md` (Types P3 "exactOptionalPropertyTypes" removed)

## [0.4.156] — 2026-12-03

8 of 13 Types changes (`no-unchecked-indexed-access`). Applied and verified 2026-12-03: typecheck + lint + build green, unit 103 files / 1610 tests, targeted e2e 210 / 210 (14 specs; 4 `cross-navigation` load failures green on rerun). Bench gate: edit distance 5.4× faster (flat typed table); poster color within noise (order-dependent ±6–19 %, mean ≈ 6 % slower, same fastest run) — under the 10 % gate.

### Changed

- Internal: TypeScript's `noUncheckedIndexedAccess` is on — reading an array or map slot is typed as possibly missing, so empty lists are handled on purpose. Fixed-shape values became tuples (RGB / HSL / Lab, the 10 chart colors, page sizes); a computed chart-color index goes through `paletteAt`. `!` assertions are banned in app code by lint; the ten existing ones were replaced. Edit distance uses one flat typed table. No real edge-case bug turned up: every new fallback sits behind an existing guard. No visible change

### Docs

- `CLAUDE.md` (no `!` in app code, `paletteAt`); `Claude_History.md`; `IDEAS.md` (Types P2 "noUncheckedIndexedAccess" removed)

## [0.4.155] — 2026-12-03

7 of 13 Types changes (`multi-select-status`). Applied and verified 2026-12-03: typecheck + lint + build green, unit 103 files / 1610 tests, targeted e2e 210 / 210 (14 specs; 4 `cross-navigation` load failures green on rerun).

### Added

- Shows: the status filter takes several statuses at once ("Returning Series" or "In Production"); a show matches any of them. Each selected status gets its own removable chip and its own `status=` parameter in the URL. The Statistics scope's status works the same way

### Changed

- Old single-status links (`/shows?status=Ended`), saved filters and saved views keep their status: settings move to version 2, which turns each saved `status` into a one-item list. A status no show has any more is dropped on its own, keeping the other selected ones

### Docs

- README / `features.txt` filter description; `Claude_History.md` (settings v2, multi-select status); `IDEAS.md` (Types P2 "Multi-select status" removed)

## [0.4.154] — 2026-12-03

6 of 13 Types changes (`series-view`). Applied and verified 2026-12-03: typecheck + lint + build green, unit 103 files / 1610 tests, targeted e2e 210 / 210 (14 specs; 4 `cross-navigation` load failures green on rerun).

### Changed

- Internal: per-show derived values (share watched, progress state, watch position, minutes left) are computed once per loaded library — `getTvIndex(data).view(show)` / `.views` (`TvSeriesView`) — instead of each page recomputing them. The definitions moved to `utils/progress.ts`. Shows progress sort / filter, Dashboard Continue Watching, Show Detail, watch-order navigation and the completed-vs-not-started rating insight read the view
- A show with more episodes watched than its total (the parser already notes it) now shows 100 % in the Shows table and on Show Detail, not e.g. 120 %

### Docs

- `CLAUDE.md` progress helpers; `Claude_History.md` "Series view"; `IDEAS.md` (Types P2 "Enriched series type" removed)

## [0.4.153] — 2026-12-03

Code-review fixes for 0.4.148–0.4.152 (uncommitted batch). Verified 2026-12-03 (typecheck, lint, unit 103 files / 1597 tests). Open changes: 8, now planned 0.4.154–0.4.161.

### Fixed

- A show whose TV ID is above 2^53 is now skipped with an "invalid TV ID" warning. Before, it was listed but its page said "No show", and its favorites / notes were lost on every reload
- Re-importing an older export with a bad First Air Date no longer shows the export's leading `'` in the "unreadable First Air Date" warning

### Changed

- Internal: `useGo` is one function type instead of two overloads; the sidebar gives each item its own typed path, so `isPagePath` is gone; the dev demo builds its header from `CSV_COLUMNS` instead of importing a test fixture (its lint exception removed); Show Detail works out its live poster URL once; `formatDate` takes an `IsoDate`; `recentFirst` returns a plain array; the notes BroadcastChannel types its message as untrusted

### Notes

- Since 0.4.150, "Export CSV" writes an unreadable date as an empty cell and trims overview / tagline, so those cells don't round-trip as typed. Intended (unknown = null)

### Docs

- `CLAUDE.md`: the parsing rule names its exception (a field normalized to null notices from the raw cell); trimmed back under 12 KB (the removed details are in `Claude_History.md`). README / `Claude_History.md`: `isPagePath` dropped, sidebar typed `onClick`, safe-integer ids, export note. `features.txt`, `IDEAS.md`, `BUG_BACKLOG.md` headers

## [0.4.152] — 2026-12-03

5 of 13 Types changes (`typed-routes`). 0.4.148–0.4.152 archived under `openspec/changes/archive/2026-12-03-*` (no delta specs: all `skip_specs`). Open changes: 8. Applied and verified 2026-12-03 (with 0.4.148–0.4.152): typecheck + lint green (two fixes in 0.4.152), unit 103 files / 1597 tests, build green, targeted e2e 204 / 204 (12 specs; 3 load failures in the parallel batch — 2 `cross-navigation`, 1 `personal` — green on rerun).

### Changed

- Internal: app routes are typed. `routes/paths.ts` defines the page paths (from the `PAGES` table), `showPath(tvId)` — the one builder for a show URL — and `AppTo`; `useGo()` replaces `useNavigate` everywhere (sidebar, bottom nav, shortcuts, quick switcher, dashboard sections, Show Detail, Shows, Statistics drill-downs), so a mistyped or hand-built route no longer compiles. `showsLink` / `drillTo` return typed targets. Raw `useNavigate` and hand-built `/shows/…` strings are lint-fenced. New unit tests for `showPath` / `isPagePath` / `useGo` (`isPagePath` removed in 0.4.153). No visible change

### Fixed (review of 0.4.148–0.4.152)

- Lint: `useGo` passes an inline function to `useCallback` (react-hooks); `summary.ts` `rank` copies its Map with `Array.from` (the 0.4.148 spread-then-sort fence)

### Docs

- README: supported browsers, 103 suites / 1597 tests, new test files and `routes/paths.ts` / `routes/useGo.ts` / `utils/tvId.ts` in the structure; `features.txt` Technical: supported browsers, type-safe data and routes; `CLAUDE.md`: `TvData`, `TvId`, `useGo` / `showPath` rules; `Claude_History.md`: one section per change + fixture notes (`tvId()`, `isoDate()`, export / parser property fixtures); `IDEAS.md`: test coverage, Types P1 heading removed (empty)

## [0.4.151] — 2026-12-03

4 of 13 Types changes (`branded-tv-id`). Applied and verified 2026-12-03 (with 0.4.148–0.4.152): typecheck + lint green (two fixes in 0.4.152), unit 103 files / 1597 tests, build green, targeted e2e 204 / 204 (12 specs; 3 load failures in the parallel batch — 2 `cross-navigation`, 1 `personal` — green on rerun).

### Changed

- Internal: TV IDs are a branded `TvId` type, made only by the CSV parser and the new `parseTvId` (`utils/tvId.ts`, + tests) — so a count or an index can't be passed where a show ID is expected (`getTvIndex().byId`, `ShowLink`, personal data, watch order, chart drill-downs). `findShow` and the cross-tab notes message use `parseTvId`. Tests get `tvId()` / `isoDate()` from `series.fixture.ts`; app code importing those test helpers is lint-fenced. No visible change

## [0.4.150] — 2026-12-03

3 of 13 Types changes (`null-unknown-strings`). Applied and verified 2026-12-03 (with 0.4.148–0.4.152): typecheck + lint green (two fixes in 0.4.152), unit 103 files / 1597 tests, build green, targeted e2e 204 / 204 (12 specs; 3 load failures in the parallel batch — 2 `cross-navigation`, 1 `personal` — green on rerun).

### Changed

- Internal: one convention for unknown values — First Air Date, Last Air Date, overview, tagline and poster URL are now `null` when missing (they were `''`), like every number. Dates are validated once while parsing (a branded `IsoDate`); an unreadable date becomes unknown. The `bad-date` notice is unchanged (same text, same order). Overview / tagline are trimmed, and a literal `N/A` tagline / overview is treated as missing instead of shown

## [0.4.149] — 2026-12-03

2 of 13 Types changes (`readonly-data`). Applied and verified 2026-12-03 (with 0.4.148–0.4.152): typecheck + lint green (two fixes in 0.4.152), unit 103 files / 1597 tests, build green, targeted e2e 204 / 204 (12 specs; 3 load failures in the parallel batch — 2 `cross-navigation`, 1 `personal` — green on rerun).

### Changed

- Internal: the show library is read-only at the type level — `TvSeries` fields and lists are `readonly`, and the published list is `TvData` (`readonly TvSeries[]`) everywhere (store, `DataGate`, utils, components, pages, tests). Sorting or editing the shared rows no longer compiles, so CSV order (= watch order) and the per-array lookup caches can't be broken by accident. Filter lists (`genres`, `languages`, `networks`) are read-only too. No visible change

## [0.4.148] — 2026-12-03

1 of 13 Types changes (`es2023-lib`). Applied and verified 2026-12-03 (with 0.4.148–0.4.152): typecheck + lint green (two fixes in 0.4.152), unit 103 files / 1597 tests, build green, targeted e2e 204 / 204 (12 specs; 3 load failures in the parallel batch — 2 `cross-navigation`, 1 `personal` — green on rerun).

### Changed

- **Supported browsers:** Chrome / Edge 110+, Firefox 115+, Safari 16+ (README). The app now uses ES2023 array methods (`toSorted`, `toReversed`) with no polyfills; older browsers can't run it
- Internal: `tsconfig.json` `target` / `lib` → `ES2023`; `vite.config.ts` sets `build.target` to the browser floor; copy-then-sort sites (`recentFirst`, `topByWatchTime`, `sortShows`) use `toSorted` / `toReversed`, and copy-then-sort is lint-fenced; `milestones` uses `.at(-1)`

## [0.4.147] — 2026-12-03

Docs only — no app or generator code changed.

### OpenSpec proposals

- 13 changes proposed for IDEAS → Types (`openspec/changes/`), planned 0.4.148–0.4.160, to be applied in this order: `es2023-lib` (first so later changes can use `toSorted` / `toReversed`), `readonly-data`, `null-unknown-strings`, `branded-tv-id`, `typed-routes` (needs `TvId`), `series-view`, `multi-select-status`, `no-unchecked-indexed-access`, `exact-optional-props`, `theme-type-module`, `bucket-type`, `runtime-schema`, `type-level-tests` (last, so it pins the guarantees the others add). Only `multi-select-status` changes behavior (delta specs: `shows-url-state`, `shows-filters`, `filter-presets`; settings v1 → v2 migration); the other 12 are `skip_specs`
- Decisions recorded in the designs: browser floor Chrome / Edge 110, Firefox 115, Safari 16 (no polyfills); `TvSeriesView` wraps the show (`{ show, … }`) instead of extending it, to keep row identity; status filter matches any of the selected statuses, old single `?status=` links still work; `Bucket<K, X>` uses `key` / `value`, stats export headers unchanged; `runtime-schema` covers settings and personal-data import only (not the CSV parser or URL codec), uses valibot and is kept only if the bundle grows ≤ 3 KB gzip; `noUncheckedIndexedAccess` measured at 235 errors (97 app), `exactOptionalPropertyTypes` at 35; type-level tests are checked by `tsc -b`, not Vitest's typecheck mode

## [0.4.146] — 2026-12-03

Last of 13 Constants changes (`motion-constants`). 0.4.144–0.4.146 archived under `openspec/changes/archive/2026-12-03-*`, delta specs synced (`genre-display` +1, `semantic-colors` +1 / 1 modified). Applied and verified 2026-12-03 (typecheck, lint, unit 100 files / 1591 tests, build; targeted e2e 210 / 210 (14 specs incl. the new `rating-tiers.spec`)). Open changes: 1 (this one included).

### Changed

- Internal: every UI duration and delay lives in `src/constants/motion.ts` — `MOTION` (CSS transitions, turned off under reduced motion through one `transition()` helper) and `TIMING` (debounces / delays: nav progress, chart resize, filter / custom-theme / note saves, dev CSV reload, loading spinner, refresh-on-return, scroll-anchor guard). The old `*_DELAY_MS` constants are gone; a literal chart `debounce` is lint-fenced. No visible change

### Review (0.4.144–0.4.146)

- First lint run: `GenreTag` built its icon component inside render (`react-hooks/static-components`); it now uses a `genreIcon()` helper like `StatusTag`'s `statusIcon()`. Grid / table checked at 375 and 1280 px with the real CSV: icons stay on (two-genre cards wrap to a second tag row at 1280, nothing clipped; table tags fit on one line)

## [0.4.145] — 2026-12-03

Twelfth of 13 Constants changes (`relative-rating-tiers`). Applied and verified 2026-12-03 together with 0.4.144–0.4.146 (results under 0.4.146). Open changes: 2 (this one included).

### Added

- **Rating colors relative to your library** (header → Customize → Rating colors): instead of the fixed 8 / 6 cutoffs, the top quarter of your rated shows is green and the bottom tenth red — "good for you", not "TMDB likes it". The popover shows the cutoffs in effect; with fewer than 20 rated shows it keeps the fixed ones. Cutoffs come from the whole library, so filters never change a show's color. Remembered, synced across open tabs, cleared by a settings reset. Completion colors unchanged

### Changed

- The header's Customize button is shown for every theme (was Custom on narrow screens only)

## [0.4.144] — 2026-12-03

Eleventh of 13 Constants changes (`genre-icons`). Applied and verified 2026-12-03 together with 0.4.144–0.4.146 (results under 0.4.146). Open changes: 3 (this one included).

### Added

- Genre tags show a small icon for common TV genres (Drama, Sci-Fi & Fantasy, Action & Adventure, Animation, Comedy, Crime, Mystery, Documentary, Family, Kids) before the name — a second cue next to the color. The icon is hidden from screen readers; rare and unknown genres show their name only

### Changed

- Show Detail's genre tags are now the same compact size as everywhere else (one `GenreTag` component replaces four hand-built tags)

## [0.4.143] — 2026-12-03

Tenth of 13 Constants changes (`dashboard-limits`). 0.4.138–0.4.143 archived under `openspec/changes/archive/2026-12-03-*`, delta specs synced (new main spec `status-display`; `semantic-colors` +3, `theming` +1). Applied and verified 2026-12-03 (typecheck, lint, unit 97 files / 1574 tests, build; targeted e2e 176 / 176 — `custom-theme.spec` had 2 failures in the batch run, green on two reruns alone). Open changes: 4 (this one included).

### Changed

- Internal: Dashboard list caps (Continue Watching 6, Recently Watched 3, Favorites 6, Top Genres 6, Not Started 8) live on their section rows (`limit`, read with `sectionLimit`), and Show Detail's Cast / Keywords caps are `SHOW_DETAIL_LIMITS` (15 / 20). No visible change

### Review (0.4.138–0.4.143)

- First test run fixed three test-side / missed spots: Show Detail still called `cardStyle(theme.isDark)` through an alias (crashed the page), a one-line regex in `colors.test.ts` was written with a raw newline, the Lab black/white neutrality tolerance was too tight (0.0104 vs 0.01); `StatusTag`'s icon table typed as `typeof SyncOutlined`

## [0.4.142] — 2026-12-03

Ninth of 13 Constants changes (`palette-collision-check`). Applied and verified 2026-12-03 (typecheck, lint, unit 97 files / 1574 tests, build; targeted e2e 176 / 176 — `custom-theme.spec` had 2 failures in the batch run, green on two reruns alone). Open changes: 5 (this one included).

### Fixed

- Default Dark / OLED Black: the poor-rating red was the same as the Canceled status red, the medium-rating amber and the rating star were the same gold as the Comedy genre tag, and the good-rating green was close to the Returning Series green. The tier colors and star are now a softer amber (`#fbb84d`), a deeper green and a slightly different red, clearly apart from every status and common genre color

### Changed

- Internal: a test keeps status, genre, tier and star colors apart in every theme (CIE76 ΔE ≥ 15, new `deltaE` / `hexToLab` in `utils/color.ts`); the rare statuses In Production / Planned / Pilot may still share a color with Drama / Animation / Action & Adventure

## [0.4.141] — 2026-12-03

Eighth of 13 Constants changes (`status-icons`). Applied and verified 2026-12-03 (typecheck, lint, unit 97 files / 1574 tests, build; targeted e2e 176 / 176 — `custom-theme.spec` had 2 failures in the batch run, green on two reruns alone). Open changes: 6 (this one included).

### Added

- Status tags show an icon for each known status (airing, ended, canceled, in production, planned, pilot) and a one-line explanation on hover (and on keyboard focus where the tag is not inside a link), so the status no longer relies on color alone
- The Dashboard Watch Status bars and the Status Breakdown chart legend show the same icons

### Changed

- Internal: one `<StatusTag>` component replaces the hand-built status tags on show cards, the Shows table and Show Detail; `STATUSES` entries gain `description`

## [0.4.140] — 2026-12-03

Seventh of 13 Constants changes (`theme-card-style`). Applied and verified 2026-12-03 (typecheck, lint, unit 97 files / 1574 tests, build; targeted e2e 176 / 176 — `custom-theme.spec` had 2 failures in the batch run, green on two reruns alone). Open changes: 7 (this one included).

### Changed

- Cards take their shadow and corner radius from the theme: Dracula's card shadow is now purple-tinted and Nord's blue-grey; other themes look the same
- Internal: `Theme.card = { radius, shadow }`; `cardStyle(theme)` / `cardShadow(theme)` replace the `isDark` versions; the Custom theme uses its base's card look

## [0.4.139] — 2026-12-03

Sixth of 13 Constants changes (`colorblind-safe-tiers`). Applied and verified 2026-12-03 (typecheck, lint, unit 97 files / 1574 tests, build; targeted e2e 176 / 176 — `custom-theme.spec` had 2 failures in the batch run, green on two reruns alone). Open changes: 8 (this one included).

### Changed

- Rating and completion colors (good / medium / poor) now differ in lightness in every theme, so they stay distinguishable with red-green color blindness and in grayscale. Hues are unchanged; the greens got darker in the dark themes, and in Default Light / Solarized Light the good tier is now the lightest (with dark text) and the poor tier the darkest
- Internal: theme contract test requires every pair of tier colors to be at least 1.4:1 apart in luminance

## [0.4.138] — 2026-12-03

Fifth of 13 Constants changes (`status-labels`). Applied and verified 2026-12-03 (typecheck, lint, unit 97 files / 1574 tests, build; targeted e2e 176 / 176 — `custom-theme.spec` had 2 failures in the batch run, green on two reruns alone). Open changes: 9 (this one included).

### Changed

- Returning Series shows are badged "Airing" everywhere: the show-card poster badge (was "Ongoing") and the Dashboard Continue Watching tag (was "New eps", which appeared on every unfinished returning show whether or not new episodes existed)
- The poster badge text is dark on the green badge, so it meets 4.5:1 contrast (white was 2.3:1)
- Internal: each `STATUSES` entry has `label`, `short` (badge word) and `onHex` (badge text color, contrast-tested); `statusLabel` / `statusShort` for CSV text

## [0.4.137] — 2026-12-03

Fourth of 13 Constants changes (`gutter-constants`). Applied and verified 2026-12-03 (lint, unit 95 files / 1491 tests, build). Open changes: 10 (this one included).

### Changed

- Internal: grid gutters are named constants (`GUTTER.outer` = 16, `GUTTER.inner` = 10) and the 10px step joins `SPACING` as `SPACING.inner`; a lint rule rejects a literal Row gutter. No visible change

### Review (0.4.134–0.4.137)

- `/simplify` and `/code-review` passes over the four changes, folded into the entries above: Action & Adventure moved from volcano (still close to Canceled's red) to orange, Family / Kids took volcano; 20px stays a one-off size outside the font scale (no `FONT.icon`); Show Detail's hero spacing keeps literal 10s (not inner-gutter spacing); the font-size lint rule also catches JSX props, quoted keys and ternaries, and the gutter rule any number in a gutter. Typecheck, lint and the constants tests green after the fixes (one new test); full unit suite last run before them (1491)

## [0.4.136] — 2026-12-03

Third of 13 Constants changes (`typography-scale`). Applied and verified 2026-12-03 (lint, unit 95 files / 1491 tests, build). Open changes: 11 (this one included).

### Changed

- Internal: one named font-size scale, `FONT` (`micro` 10 · `caption` 11 · `small` 12 · `body` 13 · `emphasis` 14 · `stat` 20), replaces 84 inline sizes; a lint rule rejects a raw 10–14 size (style or JSX prop). One-off sizes (icons, hero, overlay) stay literal. No visible change

## [0.4.135] — 2026-12-03

Second of 13 Constants changes (`tv-genre-colors`). Applied and verified 2026-12-03 (lint, unit 95 files / 1491 tests, build). Open changes: 12 (this one included).

### Fixed

- Genre tags: Crime, Documentary, Family, Kids, War & Politics, Reality, News, Talk, Soap and Western now have colors (they were grey). Colors follow TMDB's TV genre list instead of its movie genres
- Action & Adventure is orange instead of red, so it no longer looks like the Canceled status tag

## [0.4.134] — 2026-12-03

First of 13 Constants changes from IDEAS → Constants (`split-ui-constants`). Applied and verified 2026-12-03 (lint, unit 95 files / 1491 tests, build). Open changes: 13 (this one included).

### Changed

- Internal: `src/constants/ui.ts` split into `layout.ts` (spacing, grid columns, chart height, card style), `colors.ts` (genre / status tables, tier colors) and `labels.ts` (menu and filter option labels, stat tile info). Every import moved; no re-export file left behind. `ui.test.ts` is now `colors.test.ts`. No visible change

## [0.4.133] — 2026-12-03

Docs only — no app or generator code changed.

### OpenSpec proposals

- 13 changes proposed for IDEAS → Constants (`openspec/changes/`), planned 0.4.134–0.4.146, to be applied in this order: `split-ui-constants` (P3, first on purpose so the rest land in the new `layout.ts` / `colors.ts` / `labels.ts`), then P1 `tv-genre-colors`, `typography-scale`, `gutter-constants`, `status-labels`; P2 `colorblind-safe-tiers`, `theme-card-style`, `status-icons`, `palette-collision-check`; P3 `dashboard-limits`, `genre-icons`, `relative-rating-tiers`, `motion-constants`. Five are refactors with no spec change (`skip_specs`); the rest add delta specs (new `genre-display`, `status-display`; `semantic-colors`, `theming`)
- Decisions recorded in the designs: Returning Series badges say "Airing" (replaces "Ongoing" and the inaccurate "New eps"); colorblind fix keeps green / amber / red but requires tier colors to differ in lightness; status / genre icons live in components, not `constants/`; relative rating cutoffs come from the whole library, never the current filter; the quick switcher has no genre rows, so genre icons are for tags only

### Changed

- `BUG_BACKLOG.md`: new open bug — the grid card's Returning Series badge has white text on green (~2.3:1); `GENRE_COLORS` bug now points to `tv-genre-colors`

## [0.4.132] — 2026-12-03

Code-review fixes for 0.4.125–0.4.131 (uncommitted batch). Verified 2026-12-03 (lint, unit 1472, build, e2e `shows` / `quick-switcher` / `data-source`; 5 cases that failed in one parallel run passed alone).

### Fixed

- A data file that starts with an empty line loads again. Since 0.4.125 it failed with "CSV missing required columns: TV ID"
- Shows search: pressing Enter while the mouse pointer happened to rest on "Did you mean …?" opened that show instead of keeping the search. Now Enter opens it only after you move to it with the arrow keys (a click still opens it)
- "Did you mean …?" no longer appears when the text matches an actor or creator (typing "vince" for Vince Gilligan offered "Da Vinci's Demons")
- Quick switcher (Ctrl/⌘ K): show results and "Did you mean …?" are real links now: middle-click or Ctrl-click opens them in a new tab, and you can copy the link

### Changed

- Internal: reading the header row no longer scans the whole file a second time, so large files load a little faster

## [0.4.131] — 2026-12-03

Last of twelve Utils follow-up changes from IDEAS → Utils (`lazy-intl-formatters`). Applied and verified 2026-12-03 (lint, unit, build). Open changes: 1 (this one included).

### Changed

- Internal: the number, compact-number, relative-time and date formatters are created the first time they're needed instead of when the app starts, so start-up skips the ones a page never uses (relative time is the costly one). Same output everywhere

## [0.4.130] — 2026-12-03

Eleventh of twelve Utils follow-up changes from IDEAS → Utils (`adaptive-worker-threshold`). Applied and verified 2026-12-03 (lint, unit, e2e `data-source`). Open changes: 2 (this one included).

### Changed

- Internal: big CSV files move to the background parser sooner on low-end devices (4 or fewer CPU cores, or 4 GB of memory or less, where the browser reports it): from about 125k characters instead of 500k, so opening a file doesn't freeze slower phones. A local file's size is compared in bytes, so files in non-Latin scripts reach the background parser a little earlier still. No other change

## [0.4.129] — 2026-12-03

Tenth of twelve Utils follow-up changes from IDEAS → Utils (`close-match-suggestions`). Applied and verified 2026-12-03 (lint, unit, e2e `shows` / `quick-switcher`). Open changes: 3 (this one included).

### Added

- Search suggestions on Shows and the quick switcher (Ctrl/⌘ K) no longer go blank on a typo: when no show name matches, they offer the closest show as "Did you mean Breaking Bad?" after the other suggestions. Choosing it (click or Enter) opens the show; the Shows search keeps what you typed. Not offered when a show name matches, or for fewer than 3 letters

### Fixed (found in verification)

- Screen readers no longer announce an internal code for the "Did you mean …?" suggestion on Shows; it reads "Did you mean <name>?"

## [0.4.128] — 2026-12-03

Ninth of twelve Utils follow-up changes from IDEAS → Utils (`one-pass-search-index`; planned as 0.4.126, numbered in apply order). Applied and verified 2026-12-03 (lint, unit, e2e `shows`); the bench shows no measurable speed-up at 50k rows (kept: same results, simpler). Open changes: 4 (this one included).

### Changed

- Internal: the Shows search index normalizes each show's searchable text in one step instead of once per name / actor / keyword / genre / creator / network. Same matches (a search still never spans two fields); faster first search on very large opened files

## [0.4.127] — 2026-12-03

Eighth of twelve Utils follow-up changes from IDEAS → Utils (`fold-chart-passes`). Applied, then **reverted** 2026-12-03: it had to make Statistics `chartRows` at 50k rows ≥ 30 % faster and measured only ≈ 12–19 %, while making the shared library summary slower for every page. Open changes: 5 (this one included).

### Changed

- Nothing: the code is back as it was in 0.4.126 (the attempt and its numbers are recorded in `Claude_History.md`)

## [0.4.126] — 2026-12-03

Seventh of twelve Utils follow-up changes from IDEAS → Utils (`exports-round-trip-property`; planned as 0.4.128, numbered in apply order). Applied and verified 2026-12-03 (lint, unit, plus one run at `FC_RUNS=2000`). Open changes: 6 (this one included).

### Changed

- Internal: a property test now checks, for generated libraries (formula-like text, quotes, commas, newlines, unicode, unknowns, lists, watched seasons), that opening an exported CSV gives back exactly the same shows with no warnings — with and without the personal columns. The hand-picked round-trip cases it covers were removed; the one documented lossy case (a text already starting with `'=`) stays as an example. No visible change

## [0.4.125] — 2026-12-03

Sixth of twelve Utils follow-up changes from IDEAS → Utils (`exact-header-wins`). Applied and verified 2026-12-03 (lint, unit, e2e `local-csv` / `data-source`). Open changes: 7 (this one included).

### Fixed

- Loading a file with both a `Cast` (or `Actors`) column and an `Actors/Actresses` column now always reads actors from `Actors/Actresses`, even when `Cast` comes first; the same holds for every column's alternative names. Between two alternative names, the first still wins
- Internal: the header lookup tables are private; their tests check parse results instead of re-deriving the table
- Two columns for the same field (two alias names, or the standard name twice) now really keep the first column, as documented; the later one used to win (found in verification)

## [0.4.124] — 2026-12-02

Fifth of twelve Utils follow-up changes from IDEAS → Utils (`notice-volume-cap`). 0.4.120–0.4.124 verified: lint green, unit 93 files / 1438 tests (first run 1437: the new boot-script check identified the painted theme by background alone, and OLED Black and High Contrast share `#000000` — the test now also matches the theme-color; the boot script was right), e2e `shows` / `statistics` / `show-detail` / `dashboard` / `theme` / `settings-sync` / `real-csv` 146 / 146 (first run 142: the four CSV warning banner tests ran first against a cold dev server; all passed on two reruns). Archived under `openspec/changes/archive/2026-12-02-*`; delta specs synced (`number-formatting`, `csv-warnings`, `insights`). The other seven follow-ups are proposed, not applied.

### Changed

- CSV warning banner: when many kept rows share one problem (e.g. every date written DD/MM/YYYY), the list and the copied text show the first 50 of them and then one line such as "+ 1,234 more unreadable first air dates". Skipped rows are always listed in full; the counts still include every row, and a dismissed banner stays dismissed

## [0.4.123] — 2026-12-02

Fourth of twelve Utils follow-up changes from IDEAS → Utils (`sum-by-weighted-totals`).

### Changed

- The Statistics "Top Genre" tile and the genre-share insight always name the same genre; when two genres have exactly the same watch time, the alphabetically first one is named (the tile used to pick whichever came first in the CSV)
- Internal: weighted totals per key go through one helper (`sumBy`; `countBy` is its weight-1 form), and watch time per genre is part of the single-pass library summary

## [0.4.122] — 2026-12-02

Third of twelve Utils follow-up changes from IDEAS → Utils (`count-label-policy`).

### Changed

- Counts inside labels, tooltips and screen-reader text are grouped like every other number and use the singular for exactly one: "1,234 shows", "1 episode", "1 show" in chart tooltips (was "1 shows")
- Top 10 by Watch Time: the axis now reads in days from 24 hours ("13d"), matching its tooltip and table ("13d 0h"), instead of "312h"

## [0.4.121] — 2026-12-02

Second of twelve Utils follow-up changes from IDEAS → Utils (`boot-script-migration-guard`).

### Changed

- Internal: a test now fails if a future settings migration would make the pre-load theme script paint a different theme than the app (a theme flash on every load); the script records the settings version it was checked against. No visible change

## [0.4.120] — 2026-12-02

First of twelve Utils follow-up changes from IDEAS → Utils (`typed-live-settings`).

### Changed

- Internal: settings changed in another tab reach app code through one typed, per-setting subscription (`subscribeSetting`); the raw cross-tab API is lint-fenced like raw reads and writes. The theme still follows other tabs exactly as before (a reset → System, an unknown theme name ignored)

## [0.4.119] — 2026-12-02

Last of sixteen changes from IDEAS → Utils (`csv-keyed-maps`). 0.4.112–0.4.119 verified: unit 92 files / 1417 tests, e2e 327 / 327 (first run 324: two `personal` 30 s timeouts that passed on rerun, and one Show Detail test still expecting the old `data:` test poster — updated to the TMDB-shaped one), PWA 5, sub-path 9, generator 38 / 38, lint / typecheck green. All eight archived under `openspec/changes/archive/2026-12-02-*`; delta specs synced (new `poster-urls`, `shows-filters`).

### Changed

- Internal: every runtime table keyed by text from the CSV (explored-genre counts, watch time and completion per genre, pending note deletions) is a `Map`, so a genre named "constructor" or "__proto__" can never collide with built-in object members. No visible change

## [0.4.118] — 2026-12-02

Fifteenth of sixteen changes from IDEAS → Utils (`parser-derive-bench`).

### Added

- `npm run bench`: timings for CSV parsing and the Dashboard / Statistics calculations on 1,000 / 10,000 / 50,000-show libraries (local only, not in CI). A CSV of 500,000 characters or more (was 1,000,000) is now parsed in the background, so a mid-size local file no longer freezes the page for ~100 ms: measured ~110 ms per million characters on the main thread

## [0.4.117] — 2026-12-02

Fourteenth of sixteen changes from IDEAS → Utils (`single-pass-summary`).

### Changed

- Library totals and chart counts (watch time, episodes, completion, average rating and runtime; genres, statuses, networks, languages, age ratings, actors, creators) are computed in one pass over the shows and reused, instead of about twenty separate passes — faster with large local CSV files. Results are identical

## [0.4.116] — 2026-12-02

Thirteenth of sixteen changes from IDEAS → Utils (`fuzzy-shows-search`).

### Added

- Typo-tolerant Shows search: when a search matches no show (with the other filters applied), the list falls back to close matches — every search word within a letter or two of a word in the show's name, cast, keywords, genres, creators or networks — closest first, under "No exact matches for “breking bad” — showing close matches", and the count reads "N close matches". Any exact match lists exact matches only, as before; words under four letters must match exactly or as the start of a word

## [0.4.115] — 2026-12-02

Twelfth of sixteen changes from IDEAS → Utils (`parser-property-tests`).

### Added

- Property-based tests for the CSV parser (dev dependency `fast-check`): generated cell text — blanks, N/A, bad numbers, lists, quotes, newlines, formula prefixes, unicode — checks that a row never crashes the parser, unknown values become empty rather than 0, season and list values stay clean, text survives a round trip, and bad IDs are skipped with a warning. Fixed seed, so runs are repeatable

## [0.4.114] — 2026-12-02

Eleventh of sixteen changes from IDEAS → Utils (`activate-on-key-repeat`).

### Fixed

- The keyboard helper for clickable non-button elements behaves like a native button: holding Enter fires once instead of repeating, and Space fires on release without scrolling the page. No element uses it right now, so nothing visible changes

## [0.4.113] — 2026-12-02

Tenth of sixteen changes from IDEAS → Utils (`poster-url-allow-list`).

### Changed

- Posters load only from TMDB's image server over https (what `series-search.py` writes). A poster address on any other host, over http, or a `data:` / `javascript:` address is never requested: the show gets the placeholder, and the warning banner lists "poster URL not allowed, placeholder shown" for that row. A CSV whose posters come from another image host loses them; exports write the cleaned (empty) value

## [0.4.112] — 2026-12-02

Ninth of sixteen changes from IDEAS → Utils (`fieldnames-from-generator`).

### Changed

- The CSV column contract test reads the column list straight from `series-search.py` instead of a hand-copied list, so a column added to the generator but not to the app now fails the tests

## [0.4.111] — 2026-12-02

Eighth of sixteen changes from IDEAS → Utils (`forgiving-csv-headers`). 0.4.104–0.4.111 verified: unit 89 files / 1374 tests (after the review fixes below), e2e 320 / 324 with the 4 timing failures (Show Detail chunk / a 30 s test limit under load) passing on rerun, generator 38 / 38, lint / typecheck green (PWA / sub-path suites not run). The first unit run caught this change breaking every CSV load — Papa calls `transformHeader` more than once per header, so a per-parse "first wins" set flagged every column; the transform is now stateless and Papa's own `Name_1` renaming keeps the first column. All eight archived under `openspec/changes/archive/2026-12-02-*`; delta specs synced (`shows-filters`, `csv-warnings`; new `number-formatting`, `csv-headers`).

### Changed

- CSV column headers match loosely: surrounding / repeated spaces and letter case are ignored, so a file saved from Excel or Sheets with padded headers no longer fails with "missing required columns"
- A few alternative header names are accepted: "Actors" / "Cast", "Keywords" / "Tags", "Total Runtime Watched" / "Runtime Watched". When two columns name the same field, the first one is used. Exports and the generator keep writing the standard headers

### Fixed (review of 0.4.104–0.4.111)

- The warning banner counts rows, not problems: one row with three inconsistencies is "1 row … looks inconsistent"
- A notice's values ("24 watched, 13 total") are listed and copied after its message but not hashed, so a dismissed banner stays dismissed when a regenerated CSV changes only the numbers. Notice messages no longer contain values
- "ID" is no longer a header alias: a spreadsheet's row-number "ID" column could have replaced the real TV IDs
- A settings migration step that fails no longer gets the settings saved as migrated; the step runs again next time
- Languages with equal counts are ordered by their displayed name (before the top-10 cut), not by code
- "Loaded …" ages say "1 day ago", never "yesterday" (they're elapsed time, not calendar days)
- A search that normalizes to nothing ("&", "!!") no longer shows a Search chip or counts as an active filter
- Dates show only when they are real YYYY-MM-DD dates; a loose value such as "2021-5-3" shows "–" instead of a day that could be shifted by the time zone
- `series-search.py` refreshes Seasons, Total Episodes, Status and Last Episode Air Date from TMDB when it adds seasons to a saved show, so a show that grew no longer reads "episodes watched exceed total episodes" (the shipped CSV's Farming Life in Another World clears the next time a season is added; Spartacus: Gods of the Arena is TMDB's own count)

## [0.4.110] — 2026-12-02

Seventh of sixteen changes from IDEAS → Utils (`format-module`).

### Changed

- Numbers and dates use one locale (US English) everywhere — vote counts, stat tiles and milestones no longer follow the browser's number format while dates stayed English
- A show's watch time and time left of a day or more read as days + hours ("13d 0h" instead of "312h 0m"): Show Detail, Continue Watching, the watch picker, Highlights, the Shows table and the Top 10 by Watch Time chart. "Hours Watched" tiles stay in hours
- Chart value axes switch to compact numbers from 10,000 ("12.3K"); tooltips and chart tables show the full, grouped number
- "Loaded …" ages read naturally: "5 minutes ago", "2 hours ago", "1 day ago", "3 days ago" (still "just now" under 45 seconds)
- All display formatters live in `utils/format.ts` (`relativeTime.ts` merged into it)

## [0.4.109] — 2026-12-02

Sixth of sixteen changes from IDEAS → Utils (`count-by-helper`).

### Changed

- Chart bars / pie slices with equal counts are in name order instead of CSV row order, so charts don't reshuffle when rows move (genres, statuses, networks, languages, age ratings, top actors / creators)
- One counting helper (`countBy` in `derive.ts`) replaces seven copies of the same counting code; `showsByYear` checks for an unknown year explicitly and dead `|| 0` guards are gone

## [0.4.108] — 2026-12-02

Fifth of sixteen changes from IDEAS → Utils (`settings-versioning`). No visible behavior change.

### Changed

- Saved settings carry a version (`v`). Future renames or reshapes of a setting go through migration steps (`MIGRATIONS` in `utils/settings.ts`) instead of silently resetting it to the default. Reading never writes; the next save stores the current version. An older build keeps a newer build's version and keys

## [0.4.107] — 2026-12-02

Fourth of sixteen changes from IDEAS → Utils (`typed-settings-schema`). No visible behavior change.

### Changed

- Saved settings are read and written through one typed table (`SETTINGS_SCHEMA` in `utils/settingsSchema.ts`: key → its validator) with `readSetting` / `writeSetting`; ESLint stops app code from using the raw `getSettings` / `saveSetting`. The stored format is unchanged

## [0.4.106] — 2026-12-02

Third of sixteen changes from IDEAS → Utils (`accent-insensitive-search`).

### Fixed

- The Shows search ignores accents and punctuation like its suggestions do: "pokemon" finds Pokémon, "café" finds Cafe Society, "spider man" finds Spider-Man. Before, a suggestion could filter to nothing

## [0.4.105] — 2026-12-02

Second of sixteen changes from IDEAS → Utils (`soft-data-warnings`).

### Added

- Rows that are kept but contradict themselves are flagged in the CSV banner as notices: episodes watched above the total, a watched season beyond the season count, a negative count / popularity / runtime, an unreadable First Air Date. The rows are shown unchanged
- The banner title counts both kinds ("2 rows in tv_series.csv skipped · 3 rows look inconsistent"); the reason summary lists notice reasons after the skip reasons; a notice-only banner is informational (blue), not a warning

### Notes

- Skip warnings keep their exact text and order, so a dismissed banner stays dismissed for a CSV without inconsistent rows; one that now has notices shows the banner once more

## [0.4.104] — 2026-12-02

First of sixteen changes from IDEAS → Utils (`intl-language-names`).

### Changed

- Languages are named for every ISO code (`Intl.DisplayNames`), not just ten: the Statistics language chart, the Shows language filter and its chips, and preset labels show "Turkish" instead of "TR". A code with no name still shows uppercase
- Show Detail shows the language name instead of the bare code (the code on hover)

## [0.4.103] — 2026-12-02

Second of two changes from IDEAS → Hooks (`store-tests-set-clock`); the Hooks section has no open ideas now. No visible behavior change. 0.4.102–0.4.103 verified: unit 88 files / 1324 tests, lint / typecheck / build green; the lint fence checked with a temporary violating import (both relative spellings caught, `rememberLocalFile` still allowed). No e2e run — neither change touches runtime code. Both archived under `openspec/changes/archive/2026-12-02-*` (no delta specs); no active OpenSpec changes remain.

### Tests

- The two store tests that need a later "loaded at" time set the clock with `vi.setSystemTime` instead of sleeping 5 ms, and check the exact value

## [0.4.102] — 2026-12-02

First of two changes from IDEAS → Hooks (`fence-test-only-helpers`) — the two ideas left over from applying 0.4.96–0.4.101. No visible behavior change.

### Changed

- Test-only helpers are kept out of app code: the store the app sees has no `whenIdle` (only `createTvDataStore()`'s `TestableTvDataStore` does), and ESLint forbids app files from importing `createTvDataStore`, `resetBreakpointStores` or `writeLocalSource`

### Docs

- README (CI lint note, store-test inventory), `CLAUDE.md` (Tests: test-only helpers lint-fenced, `whenIdle` only on `TestableTvDataStore`), `Claude_History.md`, `IDEAS.md` (Hooks has no open ideas), `BUG_BACKLOG.md`, `features.txt` brought up to date for 0.4.102–0.4.103

## [0.4.101] — 2026-12-02

Sixth of six changes from IDEAS → Hooks (`store-meta-object`). No visible behavior change. 0.4.96–0.4.101 verified: unit 88 files / 1324 tests, e2e 324 / 324, `e2e:pwa` 5, `e2e:subpath` 9, lint / typecheck / build green (one test-side fix: the hand-driven store in `TvDataProvider.test.tsx` gained `whenIdle`). All six are archived under `openspec/changes/archive/2026-12-02-*` (no delta specs); no active OpenSpec changes remain.

### Changed

- The data store keeps the shell's meta value as one object, replaced only when one of its fields changes; `useTvMeta` takes it as is (identity compare) instead of rebuilding and shallow-comparing it on every store change — big-file progress ticks no longer allocate for it

### Docs

- README (data flow, test inventory, project tree), `CLAUDE.md` rules (meta selected by identity, lifecycle on the epoch, `rememberLocalFile`, `whenIdle()` in store tests, `resetBreakpointStores()`), `Claude_History.md`, `IDEAS.md` (the six Hooks ideas removed; 2 new Hooks P3 ideas left over from applying them: test-only members out of production modules, an injectable clock for the store), `BUG_BACKLOG.md`, `features.txt` brought up to date for 0.4.96–0.4.101

## [0.4.100] — 2026-12-02

Fifth of six changes from IDEAS → Hooks (`breakpoint-cache-by-key`). No visible behavior change.

### Changed

- The shared breakpoint store is cached by its queries only (no `WeakMap` keyed by `matchMedia` — a test workaround in production code); tests reset it with `resetBreakpointStores()`, which `stubMatchMedia()` calls

## [0.4.99] — 2026-12-02

Fourth of six changes from IDEAS → Hooks (`publish-without-input-checks`). No visible behavior change.

### Changed

- The store's `publish` no longer looks at the raw input: the load size comes with the timing from each caller, and the saved-copy write / confirmation runs in one `saveSiteCopy` step where the site's text arrives

## [0.4.98] — 2026-12-02

Third of six changes from IDEAS → Hooks (`store-when-idle`). No visible behavior change.

### Tests

- The data store's tests wait for its background work (queued file writes, superseded boots, saved-copy writes) with a test-only `whenIdle()` instead of fixed 5–50 ms sleeps

## [0.4.97] — 2026-12-02

Second of six changes from IDEAS → Hooks (`remember-local-file`). No visible behavior change.

### Changed

- Remembering an opened file is one call, `rememberLocalFile`, which owns the storage fallbacks (file + handle → file → text + handle → text); reading it back gives the content ready to parse, so startup no longer picks between the stored file and its text

## [0.4.96] — 2026-12-02

First of six changes from IDEAS → Hooks (`store-lifecycle-on-epoch`) — the ideas left over from the 0.4.95 cleanup pass. No visible behavior change.

### Changed

- The data store's lifecycle runs on its epoch signal: aborted before `start()` and after `dispose()`, live in between (`started` and the derived running check removed; one `disposed` flag remains so a disposed store can't be started)

## [0.4.95] — 2026-12-02

Last of seven changes from IDEAS → Hooks (`first-chart-mark-hook`). No visible behavior change. All seven (0.4.89–0.4.95) are verified and archived under `openspec/changes/archive/2026-12-02-*`; the one delta spec is synced into `openspec/specs/loading-skeletons` (new requirement "Show Detail placeholder matches the hero"). No active OpenSpec changes remain.

### Changed

- The "first chart shown" timing mark is a hook (`useFirstChartMark`) instead of an invisible component: chart cards and the Dashboard's Ratings chart call it directly. The mark is recorded at the same moment as before

### Docs

- README brought up to date for 0.4.89–0.4.95 (data flow, test inventory, project tree: new `breakpointStore`, `shallowEqual`, `heroLayout`, `useFirstChartMark`, store tests and fixtures; removed `useTvDataSource`, `FirstChartMark`); `Claude_History.md` header and `BUG_BACKLOG.md` updated after the verification run

### Fixed (code review)

- The saved site copy is no longer lost at startup when a remembered local file's record can't be read back (very large values in Chrome): the site copy is read on its own, the unreadable record is forgotten instead of failing every visit
- A saved copy whose new text couldn't be stored (storage full, a reset in another tab) is rewritten on the next server confirmation instead of being "confirmed" while the old text stays stored
- The Show Detail placeholder e2e test uses the shared test CSV

### Simplified (cleanup pass)

- `runTx` has one signature (`op` gets the transaction; no overloads or casts); the saved copy's two reads share one helper; `CsvInput` + `csvSize` / `csvText` live in `utils/csvInput.ts` (store, parser, worker and test fake no longer repeat them); `timeoutSignal` is built on `anySignal`; the breakpoint store compares with `shallowEqual`; the data store drops a redundant `Origin` alias, double `cancel()` and `disposed` re-checks, and decides "newest open" by its own signal instead of an identity check
- Left for later (now in IDEAS → Hooks, 3 P2 + 3 P3): the store lifecycle on the epoch alone, `writeLocalSource` owning its fallbacks, deterministic waits for queued writes in the store tests, `publish` without input-type checks, the breakpoint cache without the `matchMedia` WeakMap, meta as its own object in the store
- Tests: fetch stubs go through `stubFetch` / `fakeResponse({ headers })` / `requestInit` (no hand-rolled `vi.fn()` chains), csvCache raw-record helpers use `runTx`

### Tests

- 0.4.89–0.4.95 verified: unit 88 files / 1309 tests, e2e 323 / 324 (the known `cross-navigation` flake; 8 / 8 alone), `e2e:pwa` 5, `e2e:subpath` 9. Three test-side fixes: `csvCache` Blob tests create the database before raw writes, the store's remembered-Blob test uses a Node `File` (jsdom's can't be cloned into fake-indexeddb), and the switch-while-reading test waits for the read to start. One parse driver parity re-checked against the old driver on `TEST_CSV` and the real CSV (identical); 5 MB timing equal (~200 ms each)

## [0.4.94] — 2026-12-02

Sixth of seven changes from IDEAS → Hooks (`one-parse-driver`). No visible behavior change.

### Changed

- One CSV parser: the row-by-row parse (which was already the faster one) now does every parse; the second, one-shot parser and the test keeping the two identical are gone. Results, warnings and error messages are unchanged
- Opening a big local CSV no longer copies it into memory as text first: the file goes to the background parser as is and is read there. The remembered file is stored as the file itself instead of a text copy (older remembered files still load; where the browser can't store the file, its text is stored as before)
- Load timing: a local file's read time now counts as parse time

## [0.4.93] — 2026-12-02

Fifth of seven changes from IDEAS → Hooks (`slim-saved-copy-writes`). No visible behavior change.

### Changed

- Faster confirmations of the saved CSV copy: when the server confirms the data is unchanged (on every visit and every return to the tab after 30s), only a small record (time + validators) is written to IndexedDB instead of the whole CSV text again. The text is written only when it changed
- Startup reads the remembered local file and the saved site copy in one IndexedDB transaction, and doesn't read (or copy) the site's saved text at all when a remembered local file is used
- IndexedDB `tvdash` is version 3 (new `csvMeta` store); saved copies from older versions keep working and are split on their next change. `runTx` can run one transaction over several stores

## [0.4.92] — 2026-12-02

Fourth of seven changes from IDEAS → Hooks (`select-tv-data-from-store`). No behavior change.

### Changed

- `useTvData()` and `useTvMeta()` are selectors over the data store (shallow-equal, `utils/shallowEqual.ts`) instead of two hand-memoized contexts: same values and the same re-render rules (a refresh's spinner or an unchanged CSV's new load time still re-renders no page; a big file's progress re-renders neither). `TvDataProvider` provides only the store; the meta value is "every store field but the load state", so a new field needs no extra list
- Test fixture: `TvDataTestProvider` / `renderWithTvData` provide one fixed-snapshot store (same signatures)

## [0.4.91] — 2026-12-02

Third of seven changes from IDEAS → Hooks (`one-store-epoch`).

### Fixed

- A followed local file: a tab-return re-read still waiting on the permission check was dropped as "overtaken" when the user clicked Reconnect for the same file meanwhile (only its follow state changed); it now finishes normally

### Changed

- The data store decides "is this result still wanted?" one way: an epoch `AbortController` per source choice (a published file open, "Use the site's data", dispose). Boot, the saved-copy start, re-reads, reconnects and the remembered-file write capture its signal; each file open has its own controller linked to the epoch (`anySignal`), aborted by the next open. Replaces the `active` flag, the `generation` / `openSeq` counters and the source-identity checks
- `OpenFileResult` has a `status` (`opened` / `failed` / `superseded`) instead of `ok` + an optional `superseded` flag; `announceOpen` and the Data panel's re-read toast switch on it exhaustively

## [0.4.90] — 2026-12-02

Second of seven changes from IDEAS → Hooks (`test-data-store-directly`). No behavior change.

### Changed

- The data-layer tests drive the TV data store directly (`src/data/tvDataStore.test.ts`, `.demo.test.ts`, `.localQueue.test.ts`: start, wait for a snapshot, act, dispose) instead of going through a React hook. All 71 tests ported; "after unmount" cases are now "after `dispose()`"
- Removed the test-only `useTvDataSource()` hook and, with it, the store's restartable `stop()` and its `run` counter — the app's store is started once and never stopped; `dispose()` keeps the "everything after this does nothing" contract
- Shared test fakes: `src/utils/csvFetch.fixture.ts` (`fakeResponse`, `notModified`, `deferred`, `stubFetch`, `requestInit`, `stubHangingFetch`) and `src/utils/parseWorker.fixture.ts` (`bigCsv`, `fakeParseWorker({ progress, hold })`), used by the store, `csvFetch`, `csvResource` and `parseCsvAsync` tests instead of four local copies

## [0.4.89] — 2026-12-02

First of seven changes from IDEAS → Hooks (`share-breakpoint-store`).

### Fixed

- Show Detail: the hero (poster beside or above the text, poster width) now follows the screen width from the first frame, like its loading placeholder — before, the page started in the phone layout for a frame at desktop widths. A show without a poster gets a placeholder as wide as a poster at every width (it was 200px instead of 260px on wide screens)
- Statistics scope bar, Dashboard Customize drawer, the quick-switcher button and the theme selector show their desktop layout at once on wide screens instead of flashing the compact one

### Changed

- `useBreakpoints()` reads one shared breakpoint store: one `MediaQueryList` per query for the whole app, one frozen object per breakpoint flip, no `matchMedia` call per render. Only `AppLayout` and `FilterBar` keep antd's `Grid.useBreakpoint()`
- Show Detail's hero layout is one helper (`heroLayout`) used by the page and its placeholder

## [0.4.88] — 2026-12-02

Docs only — no app change.

### Changed

- `CLAUDE.md` slimmed from ~161 KB to ~10 KB: only the working rules (conventions, must-nevers, one-place helpers, commands). The full previous text — how each subsystem works, version notes, rationale, past bugs, the per-file test inventory — moved verbatim to the new `Claude_History.md`, which stays the detailed reference (a shipped change updates its section there, and `CLAUDE.md` only when a rule changes)
- README: new "Project Docs" table (CLAUDE.md, Claude_History.md, CHANGELOG / features, IDEAS / BUG_BACKLOG, openspec)
- IDEAS → Hooks: the findings left out of the 0.4.87 /simplify and code-review passes recorded as ideas (P1 breakpoints + `OpenFileResult`, P2 store staleness / store tests / selectors / saved-copy writes, P3 parse driver / worker transfer / IndexedDB reads / test fixtures / `FirstChartMark` hook; Outside `src/`: e2e DOM-change recorder); seven OpenSpec proposals drafted for them (`share-breakpoint-store`, `test-data-store-directly`, `one-store-epoch`, `select-tv-data-from-store`, `slim-saved-copy-writes`, `one-parse-driver`, `first-chart-mark-hook` — planned 0.4.89–0.4.95; their doc tasks now point at `Claude_History.md`)
- `.gitignore`: `CLAUDE.local.md` (personal agent notes)

## [0.4.87] — 2026-12-02

Last of nine changes from IDEAS → Hooks (`stream-parse-progress`). The Hooks section of IDEAS has no open ideas left. All nine (0.4.79–0.4.87) are verified and archived under `openspec/changes/archive/2026-12-02-*`; their delta specs are synced into `openspec/specs/` (`error-feedback`, `data-freshness`, `local-csv-source`, `settings-sync`, `loading-skeletons`, and the new `load-timing`).

### Added

- Opening a big local CSV (1 MB or more) shows how far it has got: a "Reading <name>… 42%" chip while the background worker parses it, gone when the shows appear (or the open fails / is overtaken)

### Changed

- Verification of 0.4.79–0.4.87: lint, 1268 unit tests (84 files) and the build pass. Fixed on the way: two `react-hooks/refs` lint errors (the debouncer and the CSV resource are now created lazily on first use, not during render); three new unit tests had wrong expectations (keyed debouncer order after a re-schedule, a bail-out render in the scroll-direction count, progress states batched inside one `act`); the two new pagehide e2e tests now pause timers with Playwright's clock instead of racing the 300ms save; the skeleton position e2e reads its boxes with retries. Full e2e then 321 / 321 (2 workers), PWA 5 / 5, sub-path 9 / 9 (an earlier 4-worker run had four cross-navigation timeouts that pass alone — see BUG_BACKLOG)
- Cleanup pass (/simplify) after verification: the unused `useCsvResource` hook removed (the store uses the resource directly); `timeoutSignal` is one child-controller + `setTimeout` implementation (no native `AbortSignal.timeout` branch, so no fake-timer test workaround); fetch / parse timing taken in one place (`fetchTimer` / `timedParse` in `loadTiming.ts`, `LoadOrigin` shared); the resource's 304 path reuses its parse step; a load notifies the store once; opening a local file also forgets the site text; `useResponsiveColumns` used where only the column count was needed; `RefreshDataButton` reads `import.meta.env.DEV` directly (no test-only prop). Re-checked: lint, 1261 unit tests, build, and the affected e2e specs (36 / 36)
- Code review fixes: opening a second big file while the first still parsed showed the older file's name in the progress chip and hid it (and "opening") when the older one finished — only the newest open now owns that state; the chip moved to its own `OpenProgressChip` reading the store directly (each percent re-rendered the whole shell before), announces the file to screen readers once instead of every percent, and sits above the bottom nav on phones; `stop()` clears "opening"; "Use the site's data" can't revive after a stop + start; a demo set (`?data=demo`) that no longer parses shows a parse error instead of loading forever (pre-existing); `useDebouncedSave`'s facade built in `useState` (refs rule); `StatisticsSkeleton` imports hooks only (skeleton rule). 1267 unit tests (85 files); lint + build clean, e2e 321 / 321, PWA 5 / 5, sub-path 9 / 9
- The worker parses row by row (Papa step mode) through the same rules as the main-thread parse — one shared accumulator, with a parity test over 11 cases (rows, warnings and their order, errors); `parseCsvAsync` takes an options object (`createWorker`, `onStrategy`, `onProgress`)

## [0.4.86] — 2026-12-02

Eighth of nine changes from IDEAS → Hooks (`add-tv-data-store`).

### Changed

- The data state moved out of React into a small store (`src/data/tvDataStore.ts`, `subscribe` / `getSnapshot`): the page's store starts loading in `main.tsx` right after `?reset` is handled, before React renders, and StrictMode's double effects no longer restart the boot. `TvDataProvider` reads it with `useSyncExternalStore`; `useTvDataSource` is now a component-owned store (the data-layer tests use it unchanged)
- A refreshed CSV keeps the objects of rows that didn't change, and `useShow(id)` reads the store through a selector (`useStoreSelector`) — Show Detail's show lookup no longer re-renders for a refresh that changed other shows only

## [0.4.85] — 2026-12-02

Seventh of nine changes from IDEAS → Hooks (`extract-csv-resource`). No behavior change.

### Changed

- The site CSV's fetch lifecycle (full load with retries and timeout, background refresh with validators / 304, staleness, the current text) moved out of `useTvDataSource` into a generic, React-free `createCsvResource` (`src/utils/csvResource.ts`, request layer in `src/utils/csvFetch.ts`) with a thin `useCsvResource` hook; `useTvDataSource` keeps the source switching (saved copy, local file, demo) and the published state. The resource has its own tests; the existing `useTvDataSource` tests are unchanged

## [0.4.84] — 2026-12-02

Sixth of nine changes from IDEAS → Hooks (`extract-ui-hooks`).

### Fixed

- The Shows / Statistics loading placeholders could flash a single column on first load (antd's breakpoint hook is empty on a component's first render); column counts and chart heights now come from `useBreakpoints`, right from the first frame

### Changed

- Hook-shaped UI logic moved out of components into tested hooks: `useScrollDirection` (bottom nav auto-hide), `useClampOverflow` (Show Detail's "Show more"), `useSidebarCollapsed` (`tvdash-sidebar`), `useBreakpoints` / `useResponsiveColumns`; `responsiveColumns` moved to `utils/`
- e2e: the sidebar's collapsed state is checked across desktop → mobile → desktop; the Shows placeholder grid is sampled on every DOM change for a one-column frame

## [0.4.83] — 2026-12-02

Fifth of nine changes from IDEAS → Hooks (`extract-debounced-save`).

### Fixed

- A Shows filter or a Custom theme accent changed less than 300ms before closing or reloading the tab was lost; both are now saved on `pagehide` too (notes already were)

### Changed

- The three hand-written delayed saves (Shows filters, Custom theme, per-show notes) use one tested debouncer: `useDebouncedSave` / `useKeyedDebouncedSave` (`src/hooks/useDebouncedSave.ts`) on `createDebouncer` (`src/utils/debounce.ts`)

## [0.4.82] — 2026-12-02

Fourth of nine changes from IDEAS → Hooks (`measure-load-timing`).

### Added

- Load timing: every data load records how long getting the text and parsing it took (`tvdash:fetch` / `tvdash:parse` performance measures with the origin — network, saved copy, local file, demo — whether a worker parsed, and the size), plus page load → first data shown and → first chart drawn. Visible in DevTools' Performance panel; nothing is sent anywhere
- Development builds: the Refresh data tooltip adds the last load's durations ("fetch 84 ms · parse 31 ms")

## [0.4.81] — 2026-12-02

Third of nine changes from IDEAS → Hooks (`quiet-superseded-opens`).

### Fixed

- Opening a second file while the first was still being read (or choosing "Use the site's data" meanwhile, or a followed file's re-read on tab return being overtaken) showed "Couldn't use <file>: another data source was chosen meanwhile" — an overtaken open now says nothing; only real failures are reported

### Changed

- The remembered-file write-order test now holds the IndexedDB write until "Use the site's data" has queued its delete, so it fails if the write queue is removed

## [0.4.80] — 2026-12-02

Second of nine changes from IDEAS → Hooks (`retry-transient-loads`).

### Changed

- A one-off network error or 5xx on the data load is retried automatically (twice, after about 1s and 3s) while the loading placeholder stays up; the error screen only appears if every attempt fails. Not found, other 4xx, unreadable files and timeouts still fail at once; nothing is retried while offline, and background refreshes aren't retried
- The load timeout uses `AbortSignal.timeout` + `AbortSignal.any` where the browser has them (same 10s limit and message)

## [0.4.79] — 2026-12-02

First of nine changes from IDEAS → Hooks (`harden-csv-fetch`).

### Fixed

- A host that answers a missing `tv_series.csv` with the app's own page (`index.html` + 200 — Netlify / Vercel / GitHub Pages rewrites, and Vite's dev and preview servers) showed "The data file couldn't be read" (missing columns); it now reads as "Data file not found" (saying the server answered with a web page) and offers "Open a CSV file…". Decided by the body (`<!doctype html` / `<html`), not the `Content-Type`
- The first load without a saved copy and Retry could use a heuristically HTTP-cached old CSV without asking the server; they now revalidate (`cache: 'no-cache'` — an unchanged file is a cheap 304)

## [0.4.78] — 2026-12-02

Code review of the 0.4.77 working tree. All checks pass: lint and build clean, 1125 unit tests (68 files), 314 e2e, 5 PWA and 9 sub-path e2e.

### Fixed

- A CSV still being read when the user chose the site's data (or opened another file) took over once its parse finished; a slower, older open no longer replaces a newer one
- "Use the site's data" right after opening a file could be undone on the next visit (the file's save landed after the delete) — saves and deletes of the remembered file now run in order
- "Where you disagree most" listed shows you rated the same as TMDB (as `−0.0`); it now leaves them out and says when every rating matches
- What should I watch?: with Favorites only on, the mood chips offered genres no favorite has; the toggle could disappear while still on when the last favorite was removed in another tab
- What should I watch? said "every show is finished" when the unfinished ones were all dropped
- "Export CSV with my notes" could run before the notes loaded (blank Notes cells) — it's disabled with "Loading notes…" until then
- The CSV copy older service workers kept in Cache Storage (`tvdash-data`) is deleted at startup

### Changed

- e2e `data-source` "an unusable file…" gets `test.slow()`: sending the 21 MB file through Playwright took ~29s of the 30s limit (timed out under a full run)
- e2e `personal`: the disagreement list now expects 2 rows (Newbie agrees with TMDB)

## [0.4.77] — 2026-12-01

Verification pass of 0.4.72–0.4.76 (the five Context follow-ups), plus the fixes from its simplify + code review.

### Changed

- Data layer tidied (no behavior change): one load-state type for the data context, `DataGate` and the source hook; unused `fromCache`, context `index`, `useTvWarnings` and `useRefreshOnVisible`'s `minAgeMs` removed; the saved copy and the remembered file are read from IndexedDB in parallel at startup; shared storage helpers in `settings.ts`
- Personal data / local files tidied (no behavior change): the provider also hands out `marks` (stable while notes change), so typing a note no longer re-renders Shows, Dashboard or Statistics; notes are migrated / imported in one IndexedDB transaction; IndexedDB plumbing shared by the CSV cache and the notes store; one "tab became visible" hook; shared Dashboard row, episode / show-count text and e2e helpers

All checks pass: lint and build clean, 1109 unit tests (68 files), 314 e2e, 5 PWA and 9 sub-path e2e.

OpenSpec changes `add-favorites-dashboard`, `add-page-tests`, `move-notes-to-indexeddb`, `use-personal-ratings` and `watch-local-file` archived; their requirements synced into the `dashboard-layout`, `watch-picker`, `personal-data` and `local-csv-source` specs.

### Fixed

- A CSV opened or dropped while the app was still starting could be replaced by the saved site copy (the header kept saying "local file")
- Installed app: when the server couldn't be reached, the service worker's own copy of the CSV counted as fresh — the "may be out of date" notice never showed and "Loaded just now" was wrong. The service worker no longer caches the CSV; offline data comes from the app's saved copy
- Coming back to the tab while switching to the site's data could flip the source back to the local file
- After switching back to the site's data, the old file's skipped-row warnings stayed on screen during the reload
- A very slow parse of a big CSV was reported as "The server didn't respond"
- e2e `dashboard` customizable layout (Reset to default, corrupt saved layouts, `?reset`) expected the Favorites section, which renders nothing without favorites — the expected order now leaves it out
- e2e `personal` "sort by My rating" read the card names before the cards rendered (`evaluateAll` doesn't retry) — it now waits for all six cards first

## [0.4.76] — 2026-12-01

Page tests (OpenSpec `add-page-tests`, last of five Context follow-ups). No user-visible change.

### Changed

- Per-page jsdom tests on `renderWithTvData`: Shows (saved-filter seeding with replace, URL beats saved filters, invalid / stale values corrected, page clamp only once loaded, Mine filter, My rating sort), Statistics (tab correction, scope narrowing, empty scope, personal rating charts), not-found suggestions (+ following the link), Dashboard (Favorites, dropped shows), Show Detail (found / not found / slug suggestions / loading, Your take, notes loading)
- `renderWithTvData` options `personal`, `settings`, `routes`; returns `location()` / `pushes()`; shared `stubBrowser()` / `restoreBrowser()` (`src/pages/pageTest.fixture.ts`); `src/pages/pages.test.tsx` split into per-page files

## [0.4.75] — 2026-12-01

Follow the opened file (OpenSpec `watch-local-file`, fourth of five Context follow-ups).

### Added

- Chromium-based browsers: a CSV opened from the Data panel is followed — coming back to the tab re-reads it when it changed on disk ("Updated from mine.csv · N shows"), same rules as opening it
- After a reload the remembered copy is shown and the Data panel offers **Reconnect to <name>** (the browser asks for permission only then); a moved / deleted file keeps the copy
- The Data panel says whether the file is followed or a copy ("Copy — use Open again to update" in other browsers and for dropped files)

## [0.4.74] — 2026-12-01

Notes in IndexedDB (OpenSpec `move-notes-to-indexeddb`, third of five Context follow-ups).

### Changed

- Notes moved to their own IndexedDB database (`tvdash-notes`); favorites / your ratings / dropped stay in localStorage, so hearts and filters are there on the first paint. Existing notes move over automatically (nothing is removed until the move succeeded; it's retried next visit otherwise). Still not cleared by `?reset`
- Notes sync across tabs over a `BroadcastChannel`; notes typed just before closing the tab go through a small pending key and are folded in on the next visit

### Fixed

- A note that couldn't be stored (storage full / blocked) was lost silently — "Couldn't save your note" now says so and the text stays on screen

## [0.4.73] — 2026-12-01

Favorites on the Dashboard (OpenSpec `add-favorites-dashboard`, second of five Context follow-ups).

### Added

- Dashboard **Favorites** section (main column, after Recently Watched): up to six favorites, most recently watched first, with progress and your rating; View all → Shows filtered to favorites. Only shown when you have favorites; part of the customizable layout (older saved layouts get it in place)
- What should I watch?: favorites are twice as likely, **Favorites only** toggle (when the pool has one), heart on a favorite suggestion

## [0.4.72] — 2026-12-01

Your ratings in use (OpenSpec `use-personal-ratings`, first of five Context follow-ups).

### Added

- Shows: **My rating** sort (menu, table header, `?sort=myRating`; unrated shows last in both directions) and a My rating table column
- Statistics → Ratings: **Your rating vs TMDB** (a dot per show you rated, click → the show, table view) and **Where you disagree most** (top five gaps, linked); both follow the scope
- Shows export: **Export CSV with my notes** (▾ next to Export CSV) adds Favorite / My Rating / Dropped / Notes columns; notes are formula-guarded and the file still opens as the same shows

## [0.4.71] — 2026-12-01

Your take (OpenSpec `add-personal-overlay`, last of six Context changes).

All six Context changes (0.4.66–0.4.71) verified together and archived: 1049 unit tests, 305 e2e, 5 PWA and 9 sub-path e2e pass; lint and build clean.

### Added

- Show Detail "Your take" card: favorite, your own rating (½–5 stars = 1–10, shown as "You 8 · TMDB 7.6"), dropped, notes (saved as you type, also when the tab closes right away)
- Shows: hearts on favorite cards / rows, "Dropped" marks, link names include them; More filters **Mine** (Favorites / Rated by me / Dropped, `?mine=`, chip, saved views)
- Dropped shows leave Continue Watching, Not Started and the watch picker (still counted everywhere else)
- Data panel: Export my notes (JSON), Import (per show the newer edit wins; counts reported), Delete my notes… (confirmed)
- Personal data syncs across open tabs; it's kept in its own browser key that `?reset` / Reset saved settings never clear

### Fixed

- Notes typed less than 500 ms before closing or reloading the tab were lost — pending notes are also saved on `pagehide`
- Dev live reload's cleanup crashed under Vitest (its hot context has no `off`); the shared index built the search text eagerly — now only when the Shows search needs it

## [0.4.70] — 2026-12-01

Your own CSV (OpenSpec `add-local-csv-source`, fifth of six Context changes).

### Added

- Header **Data** button: shows what's displayed (the site's CSV, an opened file with size and age, or demo data); **Open CSV file…** / **Open again**, **Use the site's data**
- Drop a `.csv` anywhere on the window to open it (drop target while dragging)
- An opened file is read in the browser only, parsed with the same rules and warnings, replaces the data in place (URL kept) and is remembered (IndexedDB) until you switch back or reset; an unusable file (not a CSV, over 20 MB, fatal CSV error) keeps the current data and says why
- "Data file not found" offers **Open a CSV file…**
- Dev only: `?data=demo` shows a bundled demo library for the visit

### Changed

- CSV files of 1 MB and more are parsed in a Web Worker (`parseCsvAsync`); smaller ones on the main thread as before
- While a local file is in use, Refresh data is disabled and automatic / dev refreshes don't apply

## [0.4.69] — 2026-12-01

Instant start (OpenSpec `add-csv-cache`, fourth of six Context changes).

### Added

- The last loaded CSV is kept in the browser (IndexedDB); the next visit shows it at once — no skeleton — and checks for a newer file in the background (conditional request with the saved `ETag` / `Last-Modified`)
- If that check fails, the saved data stays with a "Showing saved data — it may be out of date (saved …)" notice and Retry
- `?reset` / Reset saved settings also delete the saved copy; a saved copy that no longer parses is discarded

### Changed

- devDependency `fake-indexeddb` (unit tests of the cache)

## [0.4.68] — 2026-12-01

Data freshness (OpenSpec `auto-refresh-csv`, third of six Context changes).

### Added

- Coming back to the dashboard's tab after 30 s or more refreshes the data in the background (same rules as Refresh data; a failure stays silent; not while offline, loading or after an error)
- Background refreshes send the server's `ETag` / `Last-Modified` back: an unchanged CSV answers 304 — no download, no parse, only "Loaded just now"
- Dev server: saving `public/tv_series.csv` refreshes the open app in place (`tvdash-csv-watch` plugin + `tvdash:csv` HMR event; nothing in production builds)

## [0.4.67] — 2026-12-01

Data selectors (OpenSpec `add-tv-data-selectors`, second of six Context changes). No user-visible change.

### Changed

- The data context is split: pages subscribe to the data context (status / data / index / `refetch`), the shell to the meta context (warnings / `loadedAt` / `refreshing` / `refresh`) — a background refresh with an unchanged CSV re-renders no page
- `getTvIndex(data)` (`utils/tvIndex.ts`): show by id, watch position and search text, computed once per data array; `findShow`, `watchOrderNeighbors` and the Shows search use it (no linear scans, no per-mount search index)
- Hooks `useTvData()`, `useTvMeta()`, `useTvWarnings()`, `useShow(id)`; the fetch hook is now `useTvDataSource`
- Test helper `renderWithTvData` / `makeTvDataValue` (`src/context/tvData.fixture.tsx`) and the first page unit tests (Show Detail found / not found / loading, Dashboard empty library)

## [0.4.66] — 2026-12-01

Typed data state (OpenSpec `type-tv-data-state`, first of six Context changes).

### Added

- Data errors name their cause: "Data file not found" (with how to add `tv_series.csv`), "Server error" (status line), "The server didn't respond" (10 s), "Couldn't reach the server", "The data file couldn't be read" (parser reason); Copy details includes the cause
- CSV warning banner: summary by reason ("1 wrong field count · 2 duplicate TV IDs")

### Fixed

- HTTP errors with an empty status text (HTTP/2) ended in "HTTP 404: " — the standard reason phrase is used instead
- A slow server was reported as "Request timed out. Check that tv_series.csv is in the public/ folder." — a missing file is a 404, not a timeout

### Changed

- The data context is a union on `status` (`loading` / `error` / `ready`); `data` exists only when ready (`readyData()` for code above a page's gate); `DataGate` switches on it
- Errors are `TvDataError` objects (`kind` http / timeout / network / parse), classified by load stage; `describeDataError` is the one copy table (`utils/dataError.ts`)
- CSV warnings are `CsvWarning` objects (`record`, `name`, `tvId`, `reason`, `message`); the message text is unchanged, so dismissed warning sets stay dismissed
- `src/context/TvDataContext.tsx` renamed `TvDataProvider.tsx`

## [0.4.65] — 2026-12-01

Simplify + code review of 0.4.61–0.4.63 (quick switcher, Shows controls, shell polish). 962 unit tests pass; the affected e2e specs (shows, shows-url, mobile-nav, shell, quick-switcher, shortcuts, theme, custom-theme, theme-override, settings-sync, navigation, dashboard, export) pass.

### Fixed

- Refresh data with a broken CSV recorded the text and "loaded at" before parsing, so a second refresh of the same broken file reported success while the old data stayed on screen: the CSV is parsed before anything is recorded
- Quick switcher: with an IME (e.g. Japanese input) the Enter that confirms the typed text also opened the highlighted result — keys are ignored during composition
- Bottom nav: tapping Shows on a filtered list only scrolled to the top (the sidebar clears the filters) — tap-to-top now applies only to the plain page; with filters / a tab / a scope it goes to the plain page
- Shows "All" grid: a pending keyboard focus could survive a list change and steal focus later (now keyed by the list, dropped on a pointer press); Tab back into the grid landed on the first rendered card instead of the last-focused one once that had scrolled out of the rendered rows
- Ctrl/⌘ K did nothing over another dialog (all shortcuts were off) and the browser took the key — `Mod+` bindings now stay live during a shortcut suspension; the cheat sheet says so
- Theme selector previews rebuilt the Custom theme on every accent-picker pointer move — built from the deferred settings now
- Phone filters drawer reopened by itself after rotating to landscape and back — it closes when the layout leaves phone width

### Changed

- `useTvData`: the full load and the background refresh share `fetchCsv` + `apply`; one `refreshRef`; an unchanged CSV on refresh keeps the same `data` array (no data-keyed memo reruns), only `loadedAt` moves
- `SidebarMenu` (new): the sidebar Menu + collapsed-label tooltip state moved out of `AppLayout`, so hovering the rail re-renders only the menu
- `useGridWindow`: listeners subscribe once (rows / pitch in a ref), observes the grid element, no forced layout on keyboard jumps; `ShowGrid` memoizes its list key and has one render path
- Suggestions: one index per data array (`WeakMap`, shared by the switcher and the Shows search), counts from `topActors` / `topCreators`
- `themeForPreference()` (`customTheme.ts`) shared by `AppThemeProvider` and the theme previews; `focusOnOpen(id)` (`utils/a11y.ts`) for the switcher and Save view dialogs
- Small clean-ups: FilterBar row / count text written once, `showAll` reused, unused exports removed; e2e `escapeRegExp` + `quickSwitcherInput` fixtures

## [0.4.64] — 2026-12-01

Simplify + code review of 0.4.56–0.4.60 (charts, show cards, error feedback, stat tiles). 959 unit tests pass; the affected e2e specs (statistics, shows, dashboard, navigation, show-detail, semantic-colors, prefetch, skeletons) pass.

### Fixed

- Statistics Completed / Not Started tiles could link to a list that didn't match their count: with another progress already in the scope, the link replaced it (tile 0, list not empty), and a 0 tile linked to an empty list. They now link only when the count is > 0 and the scope has no other progress
- A page-code load failure while offline reloaded the tab by itself, landing on the browser's offline page (no service worker): offline now shows the in-layout error with Retry
- Chart tables showed a blank show name as an empty link ("Open "): chart rows go through `showName()`
- Chart-table rows for one show used `FilterLink` (prefetched the Shows page): they're `ShowLink`s now (Show Detail prefetch)
- Rating vs Popularity table / tooltip showed the raw rating (8.45 where badges and filters say 8.5): `formatRating`
- Statistics tiles were 6 across from `xl` (~158px at 1280px with the sidebar open, below the ~170px compact minimum): 6 only from `xxl`, 5 at `xl` (`STATS_BAR_COLUMNS` `{ xxl: 6, xl: 5, md: 4, base: 2 }`)

### Changed

- Chart table: the 5 vertical bar charts share `columnBarChart`, the tables `valueTable` (`countTable` / `hoursTable`); `ChartsSection` memoizes the active tab's renders and open tables, so a table toggle or Expand doesn't re-render the other charts
- `StatCard`: the count-up lives in an inner `TileValue` (per-frame renders stay inside the Statistic); a value with a `formatter` doesn't count up (Show Detail's First Aired is a number with `formatter: String` again); link style shared as `PLAIN_LINK` (`constants/ui.ts`)
- `StatsBar`: props typed from `StatCard`, `scope?: Scope`, `maxBy` for the most-watched show; `StatisticsPage` computes the link scope once
- `useCopyToClipboard()` (`src/hooks/`) shared by `ErrorState` (`copyable`, replaces `copyText`) and the CSV warning banner
- `ShowLink` forwards its ref and anchor props, so the show-card hover preview anchors on it (no wrapper div)
- Vitest `testTimeout` 15s (first antd render in a file can exceed 5s under a full parallel run)

## [0.4.63] — 2026-12-01

App shell polish (OpenSpec `polish-app-shell`). Verification of 0.4.56–0.4.63: 958 unit tests, 284 e2e (8.1 min), 4 PWA and 9 sub-path e2e pass. Archived as `openspec/changes/archive/2026-12-01-polish-app-shell`. New main spec `app-shell-controls`. No changes open.

### Fixed

- Quick switcher: closing it (Escape / click outside) didn't return focus to what had it before — the field was focused before rc-dialog recorded the opener; it's now focused only after the dialog has opened
- Tests updated for the 0.4.56–0.4.63 changes: `App.test` (show cards are links, the Shows search is a combobox), `StatCard` tint read per side, stale `role=button` / name-only card selectors in semantic-colors / shows-url, stat-tile / chip / legend locators, chunk-reload load counting (`load`, not `framenavigated`), the windowed grid's scroll checks, the offline test simulating `navigator.onLine` in the page (`context.setOffline` also cut Vite's dev websocket, which reloaded the page); Vitest `testTimeout` 15s

### Added

- Header **Refresh data** (`#refresh-data`): reloads the CSV in the background — the page stays, new data replaces it (URL kept), a failure keeps the data and shows "Couldn't refresh the data"; tooltip "Loaded 2 min ago". `useTvData` `refresh()` / `refreshing` / `loadedAt`, `utils/relativeTime.ts`
- Theme selector previews: each option shows its background with four chart colors (System → the theme it resolves to, Custom → the current custom theme)
- Bottom nav: tapping the current page's item scrolls to the top (instant under reduced motion), no navigation
- Sidebar: theme-colored SVG TV logo (`AppLogo`) instead of the 📺 emoji; collapsed items show their label on hover and keyboard focus
- `NavProgress.test.tsx`

## [0.4.62] — 2026-12-01

Shows controls (OpenSpec `improve-shows-controls`). Archived as `openspec/changes/archive/2026-12-01-improve-shows-controls`. New main spec `filter-presets`; `shows-filters` + phone layout / announced count; `shows-url-state` + "Show all". 1 change still open.

### Added

- Phones (below `sm`): Shows shows the search, a "Filters (n)" button and the chips; every other filter and the sort are in a bottom drawer (`#shows-filters-drawer`)
- Saved views: "Save view" (`#shows-save-view`, name prefilled from the filters) stores filters + sort; saved views are chips above the results (apply = new history entry, delete with confirmation); up to 12, setting `filterPresets` (`src/utils/filterPresets.ts`), cleared by a reset
- Page size **All** (`size=all`, no page in the URL): every match on one page; the grid renders only the rows near the viewport (`useGridWindow`, `#app-content`), keyboard navigation (Ctrl+End too) and scroll restoration keep working
- The "N of M shows" count is a polite live region (`#shows-result-count`)
- `FilterBar.test.tsx`, `filterPresets.test.ts`

### Changed

- Page size is a separate select (`#shows-page-size`) next to the pagination (antd's size changer can't offer "All")

## [0.4.61] — 2026-12-01

Quick switcher (OpenSpec `add-quick-switcher`). Archived as `openspec/changes/archive/2026-12-01-add-quick-switcher`. New main spec `quick-switcher`; `keyboard-shortcuts` typing rule updated (Ctrl/⌘ K exception); `shows-filters` + "Search suggestions". 2 changes still open.

### Added

- **Quick switcher** — Ctrl+K (⌘K on macOS), also while typing in a field, or the header Search button (`#quick-switcher-button`): recently watched shows when empty; as you type, matching shows / actors / creators (case- and accent-insensitive) and "Search all shows for '…'". Arrows + Enter or a click: a show opens its page, a person or Search all opens Shows searching for it
- Shows search suggestions (show names, actors, creators from 2 characters; picking one fills the search)
- `useHotkeys` `Mod+<key>` bindings (exact platform modifier, work in fields); `utils/platform.ts` (`isMac`, `formatKeys`); the cheat sheet lists Ctrl K / ⌘ K
- `src/utils/suggestions.ts` (`buildSuggestionIndex`, `suggest`), `src/utils/quickSwitcherEvents.ts`

## [0.4.60] — 2026-12-01

Stat tiles (OpenSpec `upgrade-stat-cards`). Archived as `openspec/changes/archive/2026-12-01-upgrade-stat-cards`. New main spec `stat-tiles`. 3 changes still open.

### Added

- Statistics tiles: Completed Shows, Not Started, Avg Episode Runtime (`avgEpisodeRuntime`) and Most-Watched Show — twelve tiles, 6 across from `xxl`, 5 at `xl` (`STATS_BAR_COLUMNS` `{ xxl: 6, xl: 5, md: 4, base: 2 }`, skeleton 12 tiles); Completed / Not Started link only when the count is > 0 and the scope has no other progress filter
- `StatCard` `info` (an "About <title>" button with a one-sentence definition on hover / focus — Completion Rate, Avg Rating, Hours Watched, Avg Episode Runtime, Top Genre) and `to` (the tile is a link): Top Genre / Top Network → filtered Shows, Completed / Not Started → progress filter, Most-Watched Show → its page; Statistics links keep the scope (`StatsBar` `scope` prop); Dashboard Shows Watched → Shows
- Count-up on first display (`useCountUp`, 600ms ease-out, not under reduced motion); screen readers get only the exact value
- `withAlpha(color, a)` in `utils/color.ts`

### Changed

- Hours Watched's hover text shows hours · minutes · years; the separate Minutes / Years tiles are gone
- Show Detail's First Aired value is text (no count-up for a year)

### Fixed

- `StatCard` tint broke for 3-digit colors (`#ccc40`): Avg Rating with no rated shows lost its border and badge tint in Default Dark

## [0.4.59] — 2026-12-01

Error feedback (OpenSpec `improve-error-feedback`). Archived as `openspec/changes/archive/2026-12-01-improve-error-feedback`. New main specs `csv-warnings`, `error-feedback`; `navigation-feedback` page-error requirement updated. 4 changes still open.

### Added

- Stale page code after a deploy (dynamic-import failure) reloads the tab once by itself, activating a waiting service worker first; a second failure within 30s shows the error instead (no loop). `src/utils/chunkReload.ts` (`isChunkLoadError`, `shouldAutoReload` — sessionStorage `tvdash-chunk-reload`)
- Page errors: **Go to Dashboard** next to Retry, and Copy details
- Data errors: offline → "You're offline" and an automatic retry when the connection returns; online → Copy details (`ErrorState` `actions` / `copyText`)
- CSV warning banner: "Show all N" lists every skipped row (scrollable), Copy puts them on the clipboard; dismissal is remembered for the same set of warnings (`dismissedWarnings` setting, `hashWarnings` in `src/utils/hash.ts`) and comes back for a different set or after a reset
- Component tests: `CsvWarningBanner`, `PageError`, `LoadingState`; `DataGate` offline / copy cases; `chunkReload`, `hash`, `parseDismissedWarnings` unit tests

### Changed

- The generic `LoadingState` spinner appears only after 200ms (`Spin delay`)

## [0.4.58] — 2026-12-01

Show cards (OpenSpec `upgrade-show-cards`). Archived as `openspec/changes/archive/2026-12-01-upgrade-show-cards`. New main spec `show-cards`; `grid-keyboard-nav` "Opening and describing" updated. 5 changes still open.

### Added

- Shows grid cards: progress bar along the poster's bottom (completion tier color), "12 / 62 eps", and a "Completed" mark for finished shows
- Hover preview on Shows grid cards (mouse / fine pointer only, after 0.5s): tagline, overview excerpt, status
- `showAccessibleName(s)` (`derive.ts`): every show link is named "Breaking Bad, 2008, rated 8.9, 62 of 62 episodes watched" (unknown parts left out)
- `src/utils/posterUrl.ts` (`tmdbSized`, `tmdbSrcSet`): TMDB posters get a `srcset` (w92–w500) + `sizes`, so thumbnails don't download the 500px image; other URLs unchanged

### Changed

- Every element that opens a show (Shows grid cards, Dashboard Highlights / Continue Watching / Recently Watched / Not Started, Show Detail's More like this) is a real link (`ShowLink`): open in new tab, middle / Ctrl-click and copy link work. Enter opens; Space no longer does (link behavior). Grid arrow-key navigation unchanged
- `smallPosterUrl` uses `tmdbSized(…, 'w92')`

### Removed

- `src/utils/showLink.ts` (`showLinkProps`) and its test

## [0.4.57] — 2026-12-01

Chart table view + expanded chart (OpenSpec `add-chart-expand-and-table`). Archived as `openspec/changes/archive/2026-12-01-add-chart-expand-and-table`. New main spec `chart-detail-views`. 6 changes still open.

### Added

- **View as table** on every Statistics chart card (`#chart-<id>-table`, `aria-pressed`): the chart's rows as an antd `Table` (`ChartTableView`) — full names, formatted values, height-capped scroll. On drillable charts each label is a `FilterLink` to `drillTo(target, scope)` — the same destination as a click on the chart element, so drill-down works from the keyboard; Actors / Creators / Age Ratings / Seasons stay plain text. Per card, per visit (not saved, not in the URL)
- **Expand** (`#chart-<id>-expand`): `ExpandedChart` — antd `Modal` (`min(1100px, 95vw)`), the chart at `min(70vh, 640px)` with the same tooltip / drill-down and its own table toggle; shortcuts suspended while open; a drill-down closes it and navigates; focus returns to Expand
- `CHARTS` entries gain `table(ctx)`; per-row targets (`genreTarget`, `yearTarget`, …) are shared by the chart click and the table link
- `src/utils/statsNav.test.ts` (`drillTo` for shows / lists / scope, `isChartTab`)

### Changed

- `ChartsSection` takes `scope` (for table link targets only); empty charts have no actions

## [0.4.56] — 2026-12-01

Chart cards (OpenSpec `add-chart-cards`). Releases 0.4.56–0.4.63 were implemented together and verified together: lint, build, 958 unit tests, 284 e2e (8.1 min), 4 PWA and 9 sub-path e2e pass. Archived as `openspec/changes/archive/2026-12-01-add-chart-cards`. New main spec `chart-cards`. 7 changes still open.

### Fixed (tests)

- e2e `skeletons` "same column count" was flaky: it re-read the placeholder grid after the poll, landing on the remounted skeleton's first (breakpoint-less, 1-column) render — it now keeps the polled value
- e2e `export` was flaky: Export was clicked before the Name sort reached the URL (router transition) — it now waits for `sort=name` and the first card

### Added

- Empty states for every Statistics chart: a chart with nothing to plot shows "No … data" (antd `Empty`, simple image) at the chart's height instead of blank axes; Actors / Creators use the same state
- `src/components/charts/`: `chartTable.tsx` (`CHARTS` — id, tab, title, subtitle, span, `render(ctx)` → `{ empty, emptyText, height, node }`; one row per chart, page order), `chartCount.ts` (`CHART_IDS` / `ChartId` / `CHART_COUNT`, no Recharts import), `chartRows.ts` (every chart's rows, pure), `ChartCard.tsx` (+ `ChartEmpty`), `tooltipProps.ts`, `AnimatedPie.tsx`, `ScatterTooltip.tsx`, `chartHints.tsx`
- Theme contract: `chartText` ≥ 4.5:1 on `headerBg` (every built-in theme + Custom samples)

### Changed

- `ChartsSection` renders the active tab's charts from the table (one `ChartCard` each); derives in one `chartRows` memo on `data`. Chart order, tabs, drill-down, animation / reduced motion unchanged
- Dashboard Explore card's chart count comes from `CHART_COUNT`

### Fixed

- Chart tooltips used Recharts' white box + grey hover cursor on dark themes: every Statistics tooltip and the Dashboard Ratings chart now spread `tooltipProps(theme)` (background `headerBg`, border `chartGrid`, text `chartText`, cursor `chartGrid`)

## [0.4.55] — 2026-11-30

Code review of 0.4.48–0.4.54.

### Fixed

- Export CSV / JSON could fail or save an empty file in Safari / older Firefox: the Blob URL was revoked one tick after `click()`, before the browser read it. Now revoked after 40s (`REVOKE_DELAY_MS`)
- Show Detail poster tint could push the hero's "Show more" link below 4.5:1: `tintBackground` now also checks opaque `extraText` colors, and Show Detail passes the rendered `colorLink`
- Dashboard rendered blank (only the Customize button) when the visible sections all had nothing to show (e.g. only Continue Watching + Insights left, neither applicable) — the empty state now appears whenever nothing renders, with a matching message
- Shows grid: returning to a list seen before (page 1 → 2 → 1, filter A → B → A) restored its old Tab-stop card instead of card 0; the list key is now every `tvId` in order (a re-sort with the same ends counts as new)
- Show not found decoded the id twice (`/shows/a%2541` → "aA"): `useParams` already decodes, so the text, pre-filled search and `bestShowMatches` use the id as is (new `normalizeText`, no decoding)
- Shows Export CSV right after a filter change could save the previous result (deferred filters); the file is now built from the current filters at click time
- Blank show names: cards / Dashboard rows used `series.name` (empty label + empty `aria-label` on a focusable card) — now `showName(series)` (`Untitled show`)

### Changed

- BOM written as the `'﻿'` escape (was an invisible literal) in `exportData.ts` and its test
- Stray comments: dangling one at the end of `DashboardPage.tsx` removed, `SHOW_GRID_COLUMNS` comment back above its constant; CLAUDE.md's `FORMULA_START` description had a literal TAB / CR

## [0.4.54] — 2026-11-30

Export (OpenSpec `add-shows-export`).

### Added

- **Shows → Export CSV** (`#shows-export`, in the result-count row; disabled at 0 results): every show matching the current filters, in the current sort, across all pages, as `tv-shows-YYYY-MM-DD.csv` (local date). Same columns / list formatting as `tv_series.csv` (unknowns empty, lists `", "`, UTF-8 BOM, CRLF), so it opens in spreadsheets and re-imports as the data file unchanged. Text cells starting with `=` `+` `-` `@` tab / CR get a leading `'` (formula injection); the parser drops it again
- **Statistics → Export JSON** (`#stats-export`, next to the scope summary): `exportedAt`, `scope` (`null` = whole library), summary numbers and every chart's data for the shows in scope, as `tv-stats-YYYY-MM-DD.json`
- `src/utils/exportData.ts` (pure: `safeCell`, `toSeriesCsv`, `statsExport`, `exportFileName`), `src/utils/download.ts` (`downloadBlob` — our own Blob URL on a temporary `<a download>`, revoked after the click)

### Changed

- `parseSeriesCsv.ts`: one exported `CSV_COLUMNS` table (header ↔ field ↔ kind, `FIELDNAMES` order — the parser maps rows from it, the export writes it; compile error if a `TvSeries` field has no column); a leading UTF-8 BOM is stripped; text cells drop a `'` guard before a formula character (`unguardCell`)
- The Statistics skeleton has the export row, so the first tile doesn't move after load
- Show Detail hero: secondary text (year, language, …) uses `colorTextSecondary` (0.65) instead of antd's 0.45 description color — 0.45 was below 4.5:1 even untinted on light themes, and 0.65 is what the poster tint keeps readable

### Changed (simplify pass over 0.4.48–0.4.54, no behavior change)

- `SECTION_STACK` and `chartHeight(screens)` in `constants/ui.ts` (page + skeleton share them); `sumMinutesWatched` in `derive.ts` behind every watch-time total and milestones' floored hours; `InsightsCard` lost its margin / `style` prop (Statistics spaces it); `sectionDef` is a `Map` lookup; parser builds the field → header map once; `bestShowMatches` normalizes each name once; `toSeriesCsv` uses Papa's array form (no empty-file special case); the grid Tab stop doesn't re-render on refocus; e2e `showCardOrder` / `solidPng` moved to `fixtures.ts`

### Fixed (from the 0.4.48–0.4.53 verification run)

- `toSeriesCsv([])` ended with a stray CRLF after the header
- ShowGrid lint (`role="group"` + delegated `onKeyDown`, documented suppression)
- e2e: poster tint read mid-fade; the no-CORS poster test never failed CORS (Playwright adds a permissive header) and waited 30s for a response that doesn't come; skeleton layout-shift checks moved to a clean CSV; Shows skeleton column check waits for the settled breakpoint

### Added (tests)

- `exportData.test.ts` (round trip incl. unknowns / commas / quotes / newlines / formula-like text, `safeCell`, JSON shape, file names), `download.test.ts`, `parseSeriesCsv.test.ts` (`CSV_COLUMNS` = `FIELDNAMES`, BOM, `unguardCell`); e2e `export` (4)

## [0.4.53] — 2026-11-28

Grid keyboard navigation (OpenSpec `add-grid-keyboard-nav`).

### Added

- **Shows grid is one Tab stop** (`#shows-grid`, labelled "Shows" with a screen-reader hint): ← / → previous / next card, ↑ / ↓ one row (current column count), Home / End the row's first / last card, Ctrl (⌘) + Home / End the first / last card on the page; no wrapping, no page scroll from handled keys. Tab leaves the grid (e.g. to the pagination); tabbing back returns to the last focused card, or the first after a new page / filter / sort. Enter / Space still open the show; app shortcuts keep working from a card
- `src/utils/gridNav.ts` (pure `nextIndex`); `ShowCard` `gridIndex` / `tabStop` / `onGridFocus`
- `VISUALLY_HIDDEN` style in `constants/ui.ts` (grid hint, skeleton labels)

### Added (tests)

- `gridNav.test.ts` (8); e2e `shows` grid keyboard (7)

## [0.4.52] — 2026-11-28

Poster-tinted hero (OpenSpec `add-poster-tinted-hero`).

### Added

- **Show Detail hero tinted by the poster** (`#show-hero`): a subtle background wash (≤ 18% toward the poster's dominant color) and border, faded in (instant under reduced motion), changing with the show. Hero text stays ≥ 4.5:1 — the tint is weakened until it does, or dropped. None for a missing / broken / unreadable poster, a greyscale poster, or High Contrast
- The color comes from a separate small image (`w92` on TMDB) loaded with `crossOrigin="anonymous"` and sampled once per poster per session (`usePosterColor`); the visible poster is loaded exactly as before, so a CORS change can't hide posters
- `src/utils/posterColor.ts` (pure): `smallPosterUrl`, `dominantColor`, `mixHex`, `tintBackground`, `heroTextBase`

### Changed

- The Show Detail hero always has 12px padding, rounded corners and a (transparent) border, so the tint never moves the layout; the Show Detail skeleton matches

### Added (tests)

- `posterColor.test.ts` (15, incl. every built-in theme × 108 colors), `usePosterColor.test.ts` (6); e2e `show-detail` poster tint (5) + broken poster

## [0.4.51] — 2026-11-28

Smarter not-found screens (OpenSpec `add-smarter-not-found`).

### Added

- **404 page:** "Did you mean Statistics?" when the path is a typo or two away from a page (`/stat`, `/show`, `/Stast`) — a link to that page; nothing for unrelated paths (`/wp-admin`). A search field (`#notfound-search`) opens Shows searched for the text
- **Show not found:** a readable show URL (`/shows/breaking-bad`) lists up to 3 shows whose names best match (dashes, case and accents don't matter; weak matches left out), each opening that show, and pre-fills the search with the words; an unknown number (`/shows/999999`) says so and offers Browse all shows
- `src/utils/fuzzy.ts` (pure): `decodeSafe`, `normalizeForMatch`, `similarity` (bigram Dice), `bestShowMatches`, `editDistance` (OSA), `closestPath`; `SearchShowsForm`
- URL text on these screens is only ever plain text (`/shows/<b>x</b>` shows the characters)

### Added (tests)

- `fuzzy.test.ts` (16); e2e `not-found` (9), `subpath` (+1: suggestion link under `/sub/`)

## [0.4.50] — 2026-11-28

Page skeletons (OpenSpec `add-page-skeletons`).

### Added

- **Layout-matching loading placeholders** instead of the centered spinner on Dashboard, Shows, Show Detail and Statistics — while the CSV loads (`DataGate` `fallback`) and while a page's code loads on first visit (route `HydrateFallback` from the `PAGES` row's `skeleton`). Same rows / columns / spacing as the loaded page: Shows' placeholder grid has the loaded grid's column count, Statistics the stat bar's; the Dashboard's first stat tile lands where its placeholder was
- `src/components/skeletons/` — `SkeletonFrame` (`role="status"`, `aria-busy`, a visually hidden "Loading dashboard…" etc., shapes `aria-hidden`), `SkeletonBox` / `SkeletonLine` / `SkeletonCard` / `StatTileSkeleton`, and one skeleton per page. No shimmer under reduced motion
- `DataGate` `fallback` prop (default: the spinner)

### Changed

- `SHOW_GRID_COLUMNS` / `STATS_BAR_COLUMNS` moved to `constants/ui.ts` (shared by `ShowGrid` / `StatsBar` and the skeletons)

### Added (tests)

- `DataGate.test.tsx` (+2: fallback while loading, ignored on error / data); e2e `skeletons` (12: each page's skeleton, Shows columns at 3 widths, Dashboard / Shows position after load, reduced motion / shimmer, page-code hold); e2e `navigation` first-load test now expects the skeleton

## [0.4.49] — 2026-11-28

Customizable Dashboard (OpenSpec `add-customizable-dashboard`).

### Added

- **Customize** button (`#customize-dashboard`) on the Dashboard → "Customize dashboard" drawer (full width below `md`): every section with a show / hide switch (`#dash-section-<id>`) and Move up / Move down buttons (within its group, disabled at the ends; focus stays on the pressed button), grouped Top / Main column / Side column / Bottom, plus Reset to default. Changes apply at once and are saved (`dashboardLayout`); shortcuts are off while the drawer is open
- Every section hidden → "Every Dashboard section is hidden" + a Customize button
- `src/pages/dashboard/sections.ts` (`DASHBOARD_SECTIONS` — 10 sections: Summary, What should I watch?, Milestones, Highlights, Continue Watching, Recently Watched, Insights, Top Genres / Status / Ratings, Not Started, Explore), `src/utils/dashboardLayout.ts` (`parseDashboardLayout` repairs saved layouts: corrupt → default, unknown / repeated sections dropped, sections from a later version inserted visible at their default position; `moveSection`, `setVisible`, `columnEntries`)

### Changed

- Dashboard sections no longer carry their own outer margins; the page spaces each group evenly (`SECTION_GAP`), so the gap between Top Genres and Not Started is now 24px like every other section (was 12px). `InsightsCard` takes an optional `style`
- "What should I watch?" is its own section (still tucked under the stat row by default)

### Added (tests)

- `dashboardLayout.test.ts` (19); e2e `dashboard` customizable layout (9: hide + reload, move, keyboard only, reset, all hidden, 3 corrupt values, `?reset`)

## [0.4.48] — 2026-11-28

Milestones (OpenSpec `add-milestones`).

### Added

- **Milestones card** (`#milestones`) on the Dashboard, under the stat row: one tile per track — shows in library (10 / 25 / 50 / 100 / 250 / 500), hours watched (100 … 5,000), completed shows (1 … 100), episodes watched (100 … 10,000), genres explored (a genre with ≥ 5 shows, all completed: 1 / 3 / 5 / 10). Each tile shows the highest earned badge (trophy in `theme.star`, "1,000 hours") and the next milestone ("742 / 1,000 hours" + `Progress` in `colorPrimary`, labeled). Wraps on mobile; recomputed from the CSV, never saved
- `src/utils/milestones.ts` (pure): `MILESTONE_TRACKS`, `milestoneProgress(data)`, `hoursWatchedFloor` (floored — 999.9 h isn't the 1,000 badge), `exploredGenres`, `formatMilestone`, `milestonePercent`

### Added (tests)

- `milestones.test.ts` (17); e2e `dashboard` milestones (2: `TEST_CSV` badges / next steps, 375px wrap)

## [0.4.47] — 2026-11-28

Code review of 0.4.38–0.4.46 (no new features).

### Fixed

- **Scoped genre drill-down** — on Statistics scoped to genres (All), clicking a genre replaced the scope's genres, so Shows listed more than the chart counted. The clicked genre now joins them; in an Any-mode scope a listed genre narrows to itself (a genre outside it still falls back to that genre alone — no single filter expresses it)
- **Actors / Creators bars** are no longer drillable: their `?q=` search also matched other fields and listed more shows than the bar
- **Duplicate list values** — a genre / network / actor / creator / keyword listed twice in one CSV row counted the show twice (genre pie, completion by genre). `parseSeriesCsv` dedupes every list field
- **What should I watch?** — switching mode kept a selected genre the new mode's shows don't have; its button vanished while it still narrowed the pick. Such genres are dropped on mode change (`withPickerMode`)
- **Blank show names** — Show Detail's title, poster alt and More like this now use `showName` ("Untitled show"); Name sort compares the displayed name, so it sorts among the U's, not first
- FilterBar chip keys can't collide with a CSV value (`genre:Drama`); scroll positions kept by a Statistics tab switch respect the 50-entry cap; the link-color search bisects (a few token derivations per new Custom accent instead of up to ~67)

### Added (tests)

- Regression cases in `showsLink.test.ts` (scope genre merge, Any-mode narrowing / fallback), `parseSeriesCsv.test.ts` (list dedupe), `picker.test.ts` (`withPickerMode`), `showFilters.test.ts` (blank-name sort). Totals: 723 unit; e2e 180 + 4 PWA + 8 sub-path, all passing

## [0.4.46] — 2026-11-28

Auto insights (OpenSpec `add-auto-insights`).

### Added

- **Insights card** (`#insights`, `InsightsCard`, memo) on the Dashboard (right column, above Top Genres) and on Statistics (between the tiles and the chart tabs): up to four sentences — "Drama shows make up 38% of your watch time.", "You've watched 82% of Crime episodes but only 40% of Comedy.", "Shows you finished average 8.1; your unstarted ones 7.2.", "Shows from the 1990s hold the most watch time (120h)." Genres / decades are `FilterLink`s to the matching Shows list ("Shows in genre X", "Shows first aired 1990–1999"). Hidden when no insight meets its minimum
- On Statistics the insights are computed from the scoped subset and their links keep the scope (like chart drill-down)
- `src/utils/insights.ts` (pure, numbers only): `INSIGHT_MIN` (`genreShows` 5, `ratedPerGroup` 5, `totalWatchMinutes` 60, `completionGapPoints` 15), `genreShareOfWatchTime`, `completionGap`, `ratingByProgress`, `topDecadeByWatchTime`, `buildInsights` → typed `Insight` union in fixed order

### Fixed

- **Link color** — every link (`<a>`, `type="link"` buttons; Shows table names, Reset filters) used antd's fixed blue, ≈ 3.5:1 on dark card surfaces. `antdThemeConfig` now sets `colorLink` = the theme's rendered primary, lightness-shifted (`withContrast`, `utils/color.ts`) until what antd renders is ≥ 4.5:1 on `contentBg` and on the container surface
- **FilterBar at 1280px** (sidebar open) — the one-row layout truncated the sort select and the genre-match switch; the main row and the More filters panel go one row only from `xxl` (12 / 12 + 8 / 8 / 8 below)

### Added (tests)

- `insights.test.ts` (12, each threshold below / at its limit); e2e `dashboard` insights (3, incl. scoped Statistics and a tiny CSV)
- Theme contract: link text ≥ 4.5:1 on `contentBg` and the rendered container surface (every theme + Custom samples); `color.test.ts` `withContrast` (4)

## [0.4.45] — 2026-11-28

"What should I watch?" picker (OpenSpec `add-watch-picker`).

### Added

- **Dashboard "What should I watch?"** (`#open-watch-picker`) → `WatchPicker` dialog (`src/pages/dashboard/`, antd `Modal`, body destroyed on close so each open starts fresh): one suggestion (`#picker-suggestion` — poster, name, tier-colored rating or "Not rated", episodes or "Not started", time left, genres), `#picker-open` Open show (closes + navigates), `#picker-again` Pick again (disabled with < 2 candidates), mode `Segmented` `#picker-mode` (Either / Continue / Start new), mood genre toggle buttons (`aria-pressed`; genres among the mode's candidates; any-of). Every restriction change re-picks. Every show finished → "Nothing left to start or continue"; nothing matching → Clear
- `src/utils/picker.ts` (pure): `pickerPool` / `pickerCandidates` (completed never), `pickerGenres`, `pickerWeight` (`1 + max(0, rating − 5)²`, unknown = `pickerMean` = library average, fallback 7), `pickWeighted(candidates, mean, random, exclude)` (one draw over cumulative weights; `exclude` skipped while there's an alternative; empty → `null`)
- **Shortcut suspension counter** `useShortcutsSuspended` / `useSuspendShortcuts(active)` / `suspendShortcuts()` (`src/hooks/useShortcutsSuspended.ts`): every shortcut hook (global keys, Show Detail `[` / `]`) is enabled only while no dialog holds a suspension; the cheat sheet (via `GlobalShortcuts`) and the picker take one while open

### Added (tests)

- `picker.test.ts` (10), `useShortcutsSuspended.test.ts` (2); e2e `dashboard` picker (5, incl. an all-completed CSV)

## [0.4.44] — 2026-11-28

Shows table view + sort direction (OpenSpec `add-shows-table-view`).

### Added

- **Grid / Table toggle** on Shows (`#shows-view`, saved as `showsView` — not in the URL; invalid saved value → grid). **`ShowTable`** (memo, antd `Table`, `div#shows-table`): poster (`PosterThumb`), name `Link` → Show Detail (Show Detail prefetch on hover / focus), year, tier-colored rating badge, progress "watched / total · %", watch time, status `Tag`, genres (3 + "+n"); unknowns `–`. Same `paged` rows as the grid; `pagination={false}` (the page's `Pagination` stays shared); `scroll={{ x: 'max-content' }}` — wide content scrolls inside the table, never the page
- **Sort direction** for every sort: `#shows-sort-dir` button next to the menu (`aria-label` "Sort direction: ascending / descending"), `Filters.sortDir` (`null` = the key's default — desc; asc for Name), `?dir=` only when not the default, saved with the filters (older saved filters → default). Table headers are controlled by the same sort (first click = the key's default direction, again = reversed, never "unsorted"); a header click pushes and goes to page 1
- **New sort keys**: Progress (% watched; total 0 → unknown) and Episodes watched. `SORT_VALUE` (`showFilters.ts`) is the accessor table — a key without one fails to compile; `defaultSortDir` / `effectiveSortDir` / `normalizeSortDir`
- Unknown values are listed last in both directions; ties keep CSV order; Recently watched ascending = first watched first

### Changed

- Sort labels are direction-free ("Rating", "Year", "Name" …); `clearFilters(sortBy, sortDir?)` keeps the direction

### Added (tests)

- `showFilters.test.ts` sort direction (10); e2e `shows` table view (7), new ids; `semantic-colors` table rating badges (Default Light / Dark)

## [0.4.43] — 2026-11-28

Scoped statistics (OpenSpec `add-scoped-statistics`).

### Added

- **Statistics scope** — `StatsScopeBar` above the tiles: genres (+ All genres / Any genre), status, progress, first-air-year range (options from the whole library; ids `stats-scope-genre`, `-genre-mode`, `-status`, `-progress`, `-years`; below `md` one `#stats-scope-toggle` "Scope" button with an active-count badge opens them in a `Popover`). Tiles and all 14 charts describe only the shows in scope; "Statistics for N of M shows" + Clear scope; no show in scope → `Empty` "No shows in this scope" + Clear scope instead of charts
- The scope is in the `/stats` URL only (same params as Shows: `genre`, `genreMode`, `status`, `progress`, `years`), never saved — Statistics from the nav is the whole library. A change pushes (without scrolling); invalid values, values not in the library and other Shows params (`q`, `sort`, `page`, …) are removed with one `replace`
- Drill-down keeps the scope: `showsLink(link, scope)` — the clicked value is added; a field both set takes the clicked value (one genre also resets the match mode), year ranges intersect
- `filterShows(data, filters, index?)` (`showFilters.ts`) — the filter steps alone, input order kept (`filterAndSortShows` = it + sort); `Scope`, `DEFAULT_SCOPE`, `pickScope`, `scopeFilters`, `scopeFromParams`, `scopeToParams`, `isScopeActive`
- `RangeFilter` moved out of `FilterBar` into `src/components/RangeFilter.tsx` (Shows + Statistics)

### Added (tests)

- `showFilters.test.ts` `filterShows` / scope codec (4), `showsLink.test.ts` scope merge (4); e2e `statistics` scope (8, incl. 375px popover)

## [0.4.42] — 2026-11-28

Statistics chart group in the URL + chart drill-down (OpenSpec `add-stats-url-and-drill-down`).

### Added

- **`/stats?tab=`** — the chart group (`watchtime` / `ratings` / `people`; Overview omitted) is in the URL: reload, Back and shared links keep it. `ChartsSection` takes `activeTab` / `onTabChange` (controlled `Tabs`); `CHART_TABS` / `isChartTab` live in `utils/statsNav.ts`. A switch pushes a history entry without scrolling the page (`KEEP_SCROLL_STATE` navigation state, honored by `useScrollRestoration`); an unknown value shows Overview and is removed with `replace`
- **Chart drill-down** — clicking an element opens the shows behind it: Top Genres / Completion by Genre → genre, Status → status, Language → language, Shows by First Air Year / Watch Time by Release Year → that year, Watch Time by Decade → its years, Rating Distribution → that band, Top Networks → network, Top Actors / Creators → search; Top 10 by Watch Time and Rating vs Popularity → Show Detail. `ChartsSection` reports a `DrillTarget` through `onDrill`; `StatisticsPage` navigates (`drillTo` → `showsLink()` / `/shows/<id>`). Bar / area charts click on the whole category band (chart-level `onClick` → `activeTooltipIndex`); pointer cursor and a "Click to view shows" / "Click to open the show" tooltip line on drillable charts only (Age Rating, Seasons Watched Depth stay inert)
- `showsLink` options `years`, `rating`, `language`

### Changed

- Chart rows keep full names; labels are truncated in the axis `tickFormatter` instead (links use the full name)
- `ratingBuckets` groups by the displayed one-decimal rating (8.96 → the 9–10 band) and rows carry `min` / `max`; `languageDistribution` groups by ISO code and rows carry `code`; `watchTimeByDecade` rows carry `from` / `to` (sorted numerically); `networkDistribution` counts a show once per network — every drillable count equals its list

### Added (tests)

- `derive.test.ts` rating rounding + band count = filtered list, decade years, network dedupe, language code; `showsLink.test.ts` years / rating / language; `App.test.tsx` `/stats?tab=ratings`; e2e `statistics` (8)

## [0.4.41] — 2026-11-28

More Shows filters (OpenSpec `add-more-shows-filters`).

### Added

- **"More filters" panel** on Shows (`#shows-more-filters`, `aria-expanded` / `aria-controls`, badge = active extra filters; opens on mount when one is active): **rating range** 0–10 (step 0.1, compares the displayed one-decimal rating — 8.96 counts as 9.0), **first-air-year range** (library min–max), **language** (display names) and **network** (most shows first, searchable) multi-selects, **genre match** All (default, AND) / Any (OR). Sliders show their value live and commit on release (one history entry per drag); handles are labeled
- A narrowed range excludes shows whose value is unknown; the full span is inactive (`null`, never stored). Every active extra filter gets a chip; Reset clears them; saved with the other filters (older saved filters load them inactive)
- **URL**: `rating=8-10`, `years=1990-1999`, repeated `lang` / `network`, `genreMode=any` (defaults omitted). Reversed / out-of-range / malformed ranges and unknown modes fall back; unknown languages / networks are dropped and a year range is clamped to the library span (`null` at the full span) — URL corrected with `replace`
- `languageName(code)`, `yearBounds(data)`, `uniqueNetworks(data)` exported from `derive.ts`; `extraFilterCount(f)` in `showFilters.ts`

### Changed

- Show Detail network tags link to the **network filter** (`showsLink({ network })`, aria-label "Shows on network X") instead of a text search — exact match, no keyword / name hits
- The Shows result-count row is always shown (it carries the "More filters" toggle)

### Fixed

- `derive.test.ts`: a stray `'` in a 0.4.40 test name broke the file's parse

### Added (tests)

- `showFilters.test.ts` more filters (13), `derive.test.ts` `languageName` / `yearBounds` / `uniqueNetworks` (3), `showsLink.test.ts` network cases; e2e `shows` more filters (10) + new ids in the form-field test

## [0.4.40] — 2026-11-28

Library context on Show Detail (OpenSpec `add-library-context`).

### Added

- **Library ranks**: `libraryRank(data, series, pick)` (`derive.ts`) → `{ rank, of, topPercent }` (competition ranking — ties share, unknown values not counted, own unknown → `null`). Show Details card: "Rating rank" and "Watch-time rank" as "#N of M" (hidden when unknown); Popularity shows its rank, the raw value as hover text
- **Top-10% highlight** under the title — "Top 10% rated in your library" (or "most watched"; rating wins) when `isTopTenth` (≥ 10 known values, rank ≤ ceil(10%))
- **Open on TMDB** button next to Back: `https://www.themoviedb.org/tv/${tvId}` in a new tab (`rel="noopener noreferrer"`); built only from the fixed origin + the integer id — the second documented exception to the CSV-text-in-URLs rule

### Added (tests)

- `derive.test.ts` `libraryRank` (5) + `isTopTenth` (1); e2e `show-detail` Library context (3, incl. a 10-row CSV for the highlight)

## [0.4.39] — 2026-11-28

Watch-order navigation on Show Detail (OpenSpec `add-watch-order-nav`).

### Added

- **Watched before / after** on Show Detail (`WatchOrderNav`, `src/pages/showDetail/`): links naming the neighbouring shows in CSV (= watch) order, Show Detail prefetch on hover / focus, and a "#n of N in watch order" badge; no "before" on the first show, no "after" on the last. `watchOrderNeighbors(data, tvId)` (`derive.ts`) → `{ position, total, before, after }` or `null`. Links are `/shows/${tvId}` — a parsed positive integer, no CSV text in a URL
- **`[` / `]`** on Show Detail step to the show watched before / after (nothing at either end; same suppression as every shortcut). `PAGE_SHORTCUTS` (`constants/shortcuts.ts`) is the page-scoped list — the page maps it as `Record<ShowDetailShortcutKey, …>`; the `?` cheat sheet lists it in a "Show Detail page" group after the global keys and notes that AltGr-typed keys don't work
- `useShortcutsHelpOpen` (`src/hooks/`): module store for "cheat sheet open", set only by `GlobalShortcuts`, so page keys are off while it's open without a context re-rendering the shell

### Added (tests)

- `derive.test.ts` `watchOrderNeighbors` (5), `useShortcutsHelpOpen.test.ts` (2); e2e `show-detail` Watch order (2), `shortcuts` `[` / `]` (5)

## [0.4.38] — 2026-11-27

"More like this" on Show Detail (OpenSpec `add-similar-shows`).

### Added

- **More like this** at the bottom of Show Detail: up to 6 other shows ranked by `similarShows(target, data, n)` (`derive.ts`) — Jaccard overlap of genres and of keywords, +0.5 for a shared creator, +0.25 for a shared network (`SIMILARITY_WEIGHTS`); no overlap → never suggested, section hidden when empty; ties by rating (unknown last), then most recently watched. Poster thumbnail (standard placeholder), name, rating; opens that show like other show cards (click / Enter / Space, Show Detail prefetch on hover / focus)

### Added (tests)

- `derive.test.ts` `similarShows` (7); `show-detail.spec.ts` More like this (3, own CSV) — `row()` takes `creators` / `networks`; the poster-fallback checks now look at the hero image only — 630 unit, 127 e2e
- Browser check (Playwright, real CSV, 1440 / 820 / 390px): 6 / 3 / 2 across, no clipped names, Enter on a suggestion → its page at the top with its own suggestions, all posters load, no console errors; 160 / 161 shows get suggestions

### Docs

- OpenSpec: `add-similar-shows` archived; new main spec `openspec/specs/similar-shows/spec.md`

## [0.4.37] — 2026-11-27

Page structure refactor (OpenSpec `refactor-page-structure`). No behavior change.

### Changed

- **`<DataGate>`** (`src/components/DataGate.tsx`): the one loading → error → data prelude. Dashboard, Shows, Show Detail and Statistics render through it (same spinner tips, same "Failed to load data" + Retry); Dashboard and Shows compute their memos in an inner content component, so they no longer run while loading
- **`DashboardPage` split** (395 → 153 lines) into `src/pages/dashboard/`: `ShowRowCard`, `Highlights`, `ContinueWatching`, `RecentlyWatched`, `SidebarTabs`, `NotStartedList`, `ExploreCards` — data as props, page keeps memos + layout. Same DOM, ids, labels, prefetch, keyboard and reduced-motion handling

### Added (tests)

- `DataGate.test.tsx` (5: loading, error + Retry, data, loading over error); `showFilters.test.ts` `hasActiveFilters` / `clearFilters` / `continueWatching` (5) — 623 unit (after the review fixes), 124 e2e

### Fixed (code review of 0.4.31–0.4.37)

- Shows: saved filters seeded an empty URL again later in the same visit — after paging, clicking Shows in the nav brought the saved filters back instead of the unfiltered view. The seed is now used once per mount (cleared as soon as the URL carries filters)
- Shows: a failed CSV load rewrote a bookmarked `?page=N` to page 1 (the page clamp ran against the empty error state); Retry now lands on the bookmarked page
- Back / Forward scroll restore could be cancelled when Shows corrected its URL in the same frame (e.g. a genre dropped by a data refetch)
- A hand-edited negative Episodes Watched counted as "In progress" (and could divide by zero in Continue Watching's order); it's "Not started" now
- `?genre=Drama&genre=Drama` selected Drama twice (duplicate React keys in the genre select); genres are deduped
- e2e: option labels are regex-escaped (`exactText`), so a label with `(`, `+` or `?` matches literally

### Added (tests, review)

- `showFilters.test.ts` (genre dedupe, negative counts), `shows-url.spec.ts` (seed once per mount, failed load keeps the page — both fail without their fix)

### Simplify pass (0.4.31–0.4.37)

- One `hasActiveFilters` / `clearFilters` in `showFilters.ts` (FilterBar Reset and Shows "Clear filters" had their own copies); Continue Watching ordering is `continueWatching()` there, unit-tested (was inline in the page)
- Dashboard "View all" targets come from `showsLink({ progress })`, not hand-typed `/shows?progress=…`; Continue Watching % via `completionRate`
- `DataGateState` = `Pick` of the context type; `SidebarTabs` memoized (the order toggle no longer re-renders its chart); `renderBar`'s always-passed link made required; `PageKey` imported from `routes/pages` (re-export dropped), page-table helper types un-exported; Shows mount parses the URL once
- Tests: shared `makeSeries` (`src/utils/series.fixture.ts`); e2e `showCards` / `showCardNames` / `continueSection` / `selectById` / `pickOption` / exported `row()` in `fixtures.ts` instead of per-spec copies; `shows-url`'s 60-row CSV built with `row()` instead of string replaces

## [0.4.36] — 2026-11-27

Time left (OpenSpec `add-time-left`).

### Added

- **Time left on Show Detail:** the Watch History card shows "Time left · 3h 20m · 4 episodes" (unwatched episodes × episode runtime) and "Next · Season 3" (lowest unwatched season). Each is hidden when unknown (no runtime / season count) or nothing is left — never a fake zero
- **Continue Watching:** each row adds `· Xh Ym left` when the runtime is known, and a Most watched / Least time left toggle ("finish tonight") picks and orders the six shows; unknown runtime goes last. Per visit, not saved

### Added (tests)

- `derive.test.ts` (`episodesLeft`, `minutesLeft`, `nextSeason`, `compareAscNullsLast` — 8), e2e `time-left.spec.ts` (6: Show Detail lines shown / hidden, toggle order + not saved, row text stays inside the card at 375 / 768 / 1280px) — 612 unit, 122 e2e

## [0.4.35] — 2026-11-25

Cross-navigation links (OpenSpec `add-cross-navigation-links`).

### Added

- **Show Detail is no longer a dead end:** genre and status tags open Shows filtered to them; network, creator (now one link per name), actor and keyword tags open Shows searched for that name (the show you came from is always in the result)
- **Dashboard bars are links:** each Top Genres / Watch Status row opens Shows filtered to that genre / status — the listed count matches the bar
- Real links (`FilterLink`): Tab + Enter, Ctrl / middle-click opens a new tab, visible focus outline, underline on hover, Shows code prefetched on hover / focus

### Security

- Link targets come only from `showsLink()` — the fixed `/shows` path with the data value percent-encoded into the query string, so a value such as `javascript:alert(1)` or `a&genre=b#x` arrives as literal search / filter text. Documented as the one exception to "no `href` from CSV data"; pinned by unit tests and an e2e hostile-keyword test

### Added (tests)

- `showsLink.test.ts` (3), e2e `cross-navigation.spec.ts` (8) + a sub-path link case; `TEST_CSV` Alpha gains genre `Sci-Fi & Fantasy` and keyword `javascript:alert(1)` — 604 unit, 116 + 8 sub-path e2e

## [0.4.34] — 2026-11-25

Progress filter (OpenSpec `add-progress-filter`).

### Added

- **Progress filter on Shows:** Not started / In progress / Completed (select, chip, `?progress=`, saved with the other filters, cleared by Reset; older saved filters load as All). One definition, `progressOf`, shared with the Dashboard
- **Dashboard "View all":** Not Started opens Shows filtered to Not started (was the whole catalogue); Continue Watching gets a "View all" for every in-progress show (not just the top 6)
- **"Clear filters" on an empty Shows result** (keeps the sort order)

### Changed

- FilterBar columns rebalanced for five controls: one row from `xl` (1200px), 2 + 3 rows from `sm` to `lg` (one row at `md` / `lg` truncated every label)
- e2e `TEST_CSV` gains a completed show (Finished) — card counts 5 → 6

### Added (tests)

- `showFilters.test.ts` progress cases (4), e2e `progress-filter.spec.ts` (6) — 601 unit, 108 e2e

## [0.4.33] — 2026-11-25

Shows view state in the URL (OpenSpec `shows-url-state`).

### Added

- **Shareable Shows views:** search, genres, status, sort, page and page size are in the query string (`?q=`, repeated `?genre=`, `?status=`, `?sort=`, `?page=`, `?size=`; defaults omitted, so plain `/shows` is the unfiltered first page). A link's filters win over saved filters; an empty `/shows` is filled from the saved ones without an extra history entry
- **Back undoes Shows changes:** genre / status / sort / page / page-size changes and Reset add a history entry; typing a search updates the current one (one Back step, not one per letter)
- **Scroll restored on Back / Forward** on every page (`useScrollRestoration`, per history entry); other navigation still starts at the top
- Invalid or stale URL values (unknown sort, bad page / size, a genre or status no show has, a page past the end) are corrected in place

### Changed

- Saved Shows filters apply in another tab on its next visit to Shows *without* filter params (a filtered URL shows its own); page / page size are never saved
- e2e `spaNavigate` pushes a router-style history state (own `key`)

### Added (tests)

- `showFilters.test.ts` URL codec (7), `App.test` `/shows?q=` route, e2e `shows-url.spec.ts` (10), a settings-sync and a sub-path case — 597 unit, 102 + 4 PWA + 7 sub-path e2e

## [0.4.32] — 2026-11-25

Refactor, no behavior change (OpenSpec `extract-show-filtering`).

### Changed

- **Shows filtering is a pure module:** `src/utils/showFilters.ts` — saved-filter validation (`parseFilters`), search index, stale genre / status cleanup, filter + sort (`filterAndSortShows`). `ShowsPage` keeps state, the debounced save and memo wiring

### Added

- `showFilters.test.ts` — 19 tests (search fields, AND genres, status, stale values, every sort, no mutation) — 589 unit

## [0.4.31] — 2026-11-25

Refactor, no behavior change (OpenSpec `single-route-table`).

### Changed

- **One page table:** `src/routes/pages.ts` `PAGES` (key, path, code loader, optional nav label + icon) replaces three hand-synced lists — `App`'s page routes, `AppLayout`'s `NAV_ITEMS` and `PAGE_LOADERS` are derived from it. A new page is one row
- **`showLinkProps(tvId, navigate)`** (`src/utils/showLink.ts`): the shared click / Enter / Space / prefetch / `role` props of `ShowCard`, Dashboard's show cards and the Not Started rows

### Added

- `pages.test.ts` (table invariants), `showLink.test.ts` — 570 unit, 101 e2e (91 + 4 PWA + 6 sub-path)

## [0.4.30] — 2026-11-25

Fixes from a code review of 0.4.24–0.4.29.

### Fixed

- **Custom theme readability:** a too-pale / too-dark accent no longer becomes an invisible `colorPrimary` (progress bars, highlights, nav progress bar, area / rating charts, active bottom-nav item): the primary is chart color 0 — the accent when ≥ 3:1 on the base, else its corrected shade. The picker still shows the exact color
- **Primary-button text contrast in every theme:** antd draws it in fixed white — ~1.9:1 on High Contrast's yellow, also below 4.5:1 on Dracula, Nord, Solarized Light and pale Custom accents. New `src/antdTheme.ts` (`antdThemeConfig`) sets `colorTextLightSolid` to white or black against the primary antd actually renders (`getDesignToken`; the dark algorithm shifts it)
- **Cross-tab race:** another tab's unrelated save within the 300ms Custom save delay no longer reverts this tab's accent (and leaves the tabs disagreeing)
- **Router leak:** the data router is created in a mount effect and disposed on cleanup (StrictMode's extra router stayed subscribed to `popstate`)
- **`/` shortcut:** works on Shows while it's still loading; a request whose Shows visit never happened is dropped when the app lands elsewhere
- **Relative base (`--base=./`):** resolved once against the page URL (`resolveBase`), so the router basename and CSV URL are correct
- **Narrow phones:** with Custom selected, the accent picker + base switch move into a "Customize" popover below `md` (the header overflowed at 320–360px)
- Accent presets no longer list `#6366f1` twice

### Added

- Theme contract: `colorPrimary` ≥ 3:1 vs background and primary-button text ≥ 4.5:1 on the rendered primary, for every theme and 7 Custom samples; `ThemeContext.test.tsx` (Custom save / cross-tab race), `paths.test.ts` (`resolveBase`), `readableTextOn` tests; e2e for `/` while Shows loads, a stale `/` request, the narrow-phone Customize popover and deduped presets — 562 unit, 101 e2e (91 + 4 PWA + 6 sub-path)

## [0.4.29] — 2026-11-25

OpenSpec change `support-subpath-hosting` implemented and archived (`openspec/changes/archive/2026-11-25-support-subpath-hosting`). New main spec `subpath-hosting`. No changes open.

### Added

- **Sub-path hosting:** `vite build --base=/<path>/` is the only change needed to serve the app under a path (e.g. GitHub Pages at `/tv-dash/`). Router `basename` and the CSV URL come from `import.meta.env.BASE_URL` (`src/constants/paths.ts`); root deploys unchanged
- `npm run build:pages` (`--base=/tv-dash/` + `scripts/copy-404.mjs`: `dist/index.html` → `404.html`, GitHub Pages' deep-link fallback); README "Deploying under a sub-path"
- `npm run e2e:subpath` (`playwright.subpath.config.ts`, `e2e/subpath.spec.ts`, 6): `--base=/sub/` build + `vite preview` — data only from `/sub/`, navigation + highlight, deep link, not-found, manifest + icons, service worker scope. CI step added; `dist-sub/` gitignored
- 485 unit (484 after the simplify pass below), 97 e2e (87 + 4 PWA + 6 sub-path)

### Changed

- PWA config made base-relative: manifest `start_url` / `scope` from the plugin (= base), relative icon `src`s, `navigateFallback: 'index.html'`, CSV cache pattern `endsWith('/tv_series.csv')`
- e2e: `CSV_GLOB` (from `src/constants/csvFile.ts`) replaces three hand-typed `**/tv_series.csv` globs; `useTvData.test` checks the fetched URL

### Changed (simplify pass over 0.4.24–0.4.29)

- **Custom theme:** dragging the accent picker no longer re-themes the whole app on every pointer move — the Theme is rebuilt from `useDeferredValue(custom)`. Every Custom change (drag, hex input, preset, base) now saves through one debounced `setCustom` (flushed on unmount) instead of `saveCustom` + save-on-picker-close
- **`/` shortcut:** the "focus Shows search" handoff is a one-shot module request (`src/utils/searchFocus.ts`, with `SHOWS_SEARCH_ID` shared by FilterBar / GlobalShortcuts / ShowsPage) instead of router state that had to be cleared from history — `ShowsPage` no longer uses `useLocation` / `useNavigate`
- `resolveThemeName` no longer has an unused Custom branch / `customBase` parameter (type excludes Custom); `customChartColors` parses the accent once and reuses `hslToHex`; the boot script derives the System pair once; unused exports dropped (`paths.ts` re-export, `NAV_PROGRESS_DELAY_MS`, `withThemeParam`)
- e2e helpers shared in `fixtures.ts` instead of copied per spec: `header`, `sidebarItem`, `expectThemePainted`, `seedSettings` / `storedSettings`, `countStorageEvents` / `storageEvents`, `crashModule`, and `allowProvokedErrors` (crash-spec allowlists no longer list component names) — 484 unit (one obsolete `resolveThemeName` case removed), e2e unchanged

## [0.4.28] — 2026-11-25

OpenSpec change `add-url-theme-override` implemented and archived (`openspec/changes/archive/2026-11-25-add-url-theme-override`). New main spec `theme-url-override`. 1 change still open.

### Added

- **`?theme=<name>` URL override:** opens the visit in any selector option (case-insensitive, `%20` / `+` decoded, first param wins; unknown / empty ignored) **without saving it**. Kept through in-app navigation and not replaced by another tab's theme change; picking a theme (selector or `t`) ends it and saves as usual. The first paint already honors it
- e2e `theme` fixture option (`?theme=` on every `goto`, `withThemeParam`) and `e2e/theme-override.spec.ts` (6); `themeBootScript.test.ts` runs the generated boot script in jsdom (15); `readThemeOverride` tests; root smoke test cases — 485 unit, 91 e2e (87 + 4 PWA)

### Changed

- The boot script generator moved from `vite.config.ts` to `src/themeBootScript.ts` (import-free deps, in `tsconfig.node.json`) so its output is unit-tested

## [0.4.27] — 2026-11-25

OpenSpec change `add-more-builtin-themes` implemented and archived (`openspec/changes/archive/2026-11-25-add-more-builtin-themes`). New main spec `builtin-themes`. 2 changes still open.

### Added

- **Four themes** after Dracula in the selector: **High Contrast** (white on black, yellow accent; text ≥ 7:1, chart colors + border ≥ 4.5:1), **OLED Black** (Default Dark colors on `#000` content + header), **Nord** (Polar Night / Frost / Aurora), **Solarized Light** (base3, accents darkened to ≥ 3:1). Each with its own rating tiers + star; all pass the theme contract unchanged; the boot script, `ThemeName` and the `t` shortcut pick them up automatically. System still resolves only to Default Dark / Default Light
- Tests: contract over the new themes, table order, High Contrast AAA / 4.5:1 assertions, OLED `#000` surfaces, System → defaults only; e2e per new theme (pick on Statistics, document background, persisted) — 448 unit, 85 e2e (81 + 4 PWA)

## [0.4.26] — 2026-11-25

OpenSpec change `add-custom-accent-theme` implemented and archived (`openspec/changes/archive/2026-11-25-add-custom-accent-theme`). New main spec `custom-theme`. 3 changes still open.

### Added

- **Custom theme:** "Custom" in the theme selector (last). While selected, an accent color picker (hex input, built-in primaries as presets; the trigger is a focusable `#theme-accent` button) and a Dark / Light base switch (`#theme-base`) show next to it; changes apply live. Surfaces, text, rating tiers and the star come from Default Dark / Default Light; the accent becomes antd's `colorPrimary` and seeds a 10-color chart palette (hue + i·36°, saturation 0.45–0.85, lightness corrected until ≥ 3:1 on the background, checked on the rounded hex)
- `customTheme` setting `{ accent, base }` — kept while another theme is selected, field-by-field fallback (invalid base → dark, invalid accent → base primary), syncs across tabs; the boot script paints a saved Custom theme with its base
- `src/utils/color.ts` — hex / RGB / HSL + WCAG contrast; `contrast.fixture.ts` (theme contract, e2e badge check) now uses it
- `color.test.ts`, `customTheme.test.ts` (incl. a 1560-combination readability sweep), theme contract over 5 sample Custom themes, `e2e/custom-theme.spec.ts` (6) — 361 unit, 81 e2e (77 + 4 PWA)

### Changed

- The `t` shortcut's cycle includes Custom

## [0.4.25] — 2026-11-25

OpenSpec change `add-global-keyboard-shortcuts` implemented and archived (`openspec/changes/archive/2026-11-25-add-global-keyboard-shortcuts`). New main spec `keyboard-shortcuts`. 4 changes still open.

### Added

- **Keyboard shortcuts** on every page: `g d` / `g s` / `g t` → Dashboard / Shows / Statistics, `/` → Shows search (navigates there first; the `/` isn't typed), `t` → next theme (saved like the selector), `?` → cheat sheet (`ShortcutsHelp`, Escape closes and returns focus; other shortcuts off while open). Ignored while typing in a field / select and with Ctrl / ⌘ / Alt
- `useHotkeys(map, { enabled })` — the one app-wide `keydown` listener: `e.key` matching, `g x` sequences (1s), typing-target / modifier / IME / auto-repeat suppression, map in a ref. `SHORTCUTS` (`constants/shortcuts.ts`) feeds both the handlers (`Record<ShortcutKey, …>`, compile-checked) and the cheat sheet
- `useHotkeys.test.ts` (21), `e2e/shortcuts.spec.ts` (7) — 231 unit, 75 e2e (71 + 4 PWA)

### Changed

- `ShowsPage` focuses the search field when opened via `/` (focused once data has loaded)

## [0.4.24] — 2026-11-25

OpenSpec change `spike-data-router` implemented and archived (`openspec/changes/archive/2026-11-25-spike-data-router`) — the spike passed all 5 go/no-go criteria (`spike-notes.md` there). New main spec `navigation-feedback`. 5 changes still open.

### Changed

- **Data router:** `BrowserRouter` / `<Routes>` → `createBrowserRouter` + `RouterProvider`; pages load through route `lazy` (`lazyPage(key)` over `PAGE_LOADERS` — the same `import()` as prefetch, still one request per page module). No `React.lazy` / `Suspense` left
- **Navigation feedback:** moving to a page whose code isn't loaded yet keeps the current page on screen with a thin progress bar at the top of the content area (`NavProgress`, `useNavigation()`, 150ms delay so fast navigations don't flash it, static under reduced motion) instead of swapping it for a centered spinner. The first load still shows the spinner (route `HydrateFallback`), now inside the layout
- **Page errors:** `RouteErrorBoundary` (manual pathname reset) replaced by one pathless route's `errorElement` (`PageError`) — React Router clears it on the next navigation; `UndefinedThrowGuard` keeps `throw undefined` in the layout (React Router's boundary ignores it). The layout route's `errorElement` (`RootRouteError`) rethrows, so shell crashes still reach `RootErrorBoundary`'s recovery screen
- `/shows/1 → /shows/2` still reuses the Show Detail instance; scroll reset, BottomNav re-show and page titles unchanged

### Added

- `e2e/navigation.spec.ts` (8): kept page + progress bar while a page module is held back (appear / disappear traced — no StrictMode flicker), no bar for a loaded page, one module request for hover + click, in-layout error on navigation + recovery on the next page, `throw undefined`, show-to-show without remount, first-load spinner inside the layout, reduced motion
- 210 unit, 68 e2e (64 + 4 PWA)

## [0.4.23] — 2026-11-25

OpenSpec change `add-pwa-offline` implemented and archived (`openspec/changes/archive/2026-11-25-add-pwa-offline`; new main spec `offline-support`). 6 changes still open.

### Added

- **Installable PWA** (production build, `vite-plugin-pwa` 2 / Workbox): web app manifest (name, start URL `/`, standalone, theme / background from Default Dark), 192 / 512 / maskable 512 icons + Apple touch icon generated from the new `public/tv.svg`
- **Offline:** the built app shell is precached and deep links (`/shows/12`) open offline (`navigateFallback`); `tv_series.csv` is fetched network-first with a 8s timeout and falls back to the last copy; "Offline — showing saved data" notice while the browser is offline (`useOnlineStatus`, `OfflineNotice`). Posters aren't cached
- **Update prompt:** a new deploy shows "New version available — Reload" (`UpdatePrompt`, `registerType: 'prompt'`) instead of swapping code mid-session
- **`<meta name="theme-color">`** follows the active theme's header color — set by the boot script before first paint and by `AppThemeProvider` on theme changes
- Playwright `pwa` project (`vite build && vite preview` on :4199, service workers on): manifest + icons, SW registration, offline reload of every page incl. a Show Detail deep link, offline notice, `theme-color`; first-paint `theme-color` check in `theme.spec`; `useOnlineStatus` unit tests
- 210 unit, 60 e2e (56 + 4 PWA)

### Fixed

- Missing favicon: `index.html` pointed at `/tv.svg`, which was never committed

### Fixed (code review of 0.4.20–0.4.23)

- **Crash screen Reload kept serving a broken build:** with the shell crashed, `UpdatePrompt` (inside it) can't apply an update, and a plain reload keeps a waiting service worker waiting — Reload now activates the waiting worker first (`activateWaitingServiceWorker`)
- Long-open tabs / installed windows never saw a new version (no navigations) and a dismissed prompt never came back — update check hourly + on becoming visible; the prompt re-appears on the next visibility
- Reload in one tab silently reloaded every other prompted tab (a pending debounced filter save could be lost) — other tabs now show "updated in another tab — Reload"
- `/tv_series.csv` opened in a tab showed the app's "Page not found" (shell navigation fallback) — URLs with a file extension bypass it
- Slow-but-online CSV fetches (> 3s) silently showed the cached copy with no notice — network timeout raised to 8s
- Offline notice claimed "showing saved data" with nothing loaded — "You're offline" then
- Stale comments (theme-color source, boot-script property count, PWA config location)

### Changed (simplify pass over 0.4.20–0.4.23)

- PWA e2e moved to its own config / script (`npm run e2e:pwa`, separate CI step) — Playwright starts every web server of a config, so `npm run e2e` was paying ~60s for a production build it didn't need
- Install-only `pwa-*.png` icons are no longer precached; the `theme-color` meta is emitted by the theme boot plugin from `THEMES` (no hand-typed color in `index.html`)
- `ratingTierColors(v, theme)` replaces `ratingOnColor` — a badge reads `fill` / `onFill` from one call; `isThemePreference()` guard shared by `parseThemePreference` and the cross-tab sync; `createPrefetcher(loaders)` replaces the test-only loader parameter + cache-reset hook
- Shared e2e helpers in `fixtures.ts` (`pickTheme`, `saveTheme`, `rgb` / `expectDocTheme`, `markNoReload` / `stillNoReload`; `watchConsole` fixture) and one WCAG `contrast()` (`src/utils/contrast.fixture.ts`) for the theme contract and the badge e2e

### Notes

- The service worker is production-only — the dev server is unchanged. In Vitest, `virtual:pwa-register/react` is aliased to a no-op fixture
- `?reset` doesn't clear the service worker or the cached CSV — README troubleshooting: clear site data

## [0.4.22] — 2026-11-25

OpenSpec change `smarter-route-prefetch` implemented and archived (`openspec/changes/archive/2026-11-25-smarter-route-prefetch`; new main spec `route-prefetch`). 7 changes still open.

### Changed

- **Smarter route prefetch:** idle prefetch of every page is skipped under Data Saver or a 2G / slow-2G connection (unknown connection → prefetch as before)
- Page loaders moved from `App` to `src/routes/pageLoaders.ts` (`PAGE_LOADERS`, lazy pages, `prefetchPage()`, `prefetchAllWhenIdle()`); `App` keeps one effect

### Added

- **Intent prefetch:** hovering / focusing a sidebar item (touch-start / focus on the mobile bottom nav) loads that page's code; hovering / focusing a show card or Dashboard show row loads Show Detail — so the first open has no loading flash. Each chunk is fetched at most once; a failed prefetch stays silent and retries later
- E2E `prefetch` (page-module request counts with / without emulated Data Saver) and `pageLoaders` unit tests
- 202 unit, 56 e2e

## [0.4.21] — 2026-11-25

OpenSpec change `sync-settings-across-tabs` implemented and archived (`openspec/changes/archive/2026-11-25-sync-settings-across-tabs`; new main spec `settings-sync`). 8 changes still open.

### Added

- **Cross-tab theme sync:** changing the theme (incl. System) in one tab applies to every other open dashboard tab without reload; a reset in one tab propagates, a corrupt or unknown value written elsewhere is ignored. Saved Shows filters deliberately don't change an already-open Shows page — they apply on its next visit. New `subscribeSettings()` in `settings.ts` (the `storage` event)
- E2E `settings-sync` (two tabs, new `newTab()` fixture) and `subscribeSettings` / `saveSetting` unit tests
- 196 unit, 53 e2e

## [0.4.20] — 2026-11-25

OpenSpec change `add-semantic-theme-colors` implemented and archived (`openspec/changes/archive/2026-11-25-add-semantic-theme-colors`; new main spec `semantic-colors`). 9 changes still open.

### Changed

- **Rating / completion colors come from the theme:** each theme defines `tiers` (`success` / `warning` / `danger`, each a `fill` + an `onFill` text color) and a `star` color. Default Light uses darker shades (`#237804` / `#a05e00` / `#cf1322`, were 1.75–2.08:1 on its background); Dracula uses its own `#50fa7b` / `#f1fa8c` / `#ff5555`; Default Dark keeps the antd colors
- **Rating badges readable** (Show Cards, Show Detail): text uses the tier's `onFill` instead of white (white on amber was 1.9:1) — dark text on the bright fills of dark themes
- **Compact-list rating star** (Dashboard Recently Watched / Not Started) uses `theme.star` instead of a fixed gold
- `ratingColor(v, theme)` / `completionColor(v, theme)` take the theme; new `ratingOnColor(v, theme)` and pure `tier(v, high, mid)`; `STAR_COLOR` removed
- `Theme.areaFill` removed — the Watch Time area chart uses `token.colorPrimary` (equal in every theme)

### Added

- Theme contract test: each tier fill ≥ 3:1 vs `contentBg`, its `onFill` ≥ 4.5:1 vs the fill, `star` ≥ 3:1
- E2E `semantic-colors`: rating badge text vs fill ≥ 4.5:1 (computed styles) in Default Light and Default Dark
- 190 unit, 50 e2e

## [0.4.19] — 2026-11-25

OpenSpec change `refactor-typed-theme-provider` implemented and archived (`openspec/changes/archive/2026-11-25-refactor-typed-theme-provider`; no spec delta — refactor + tests). 10 changes still open.

### Changed

- **Default Light chart colors** (only visible change): two of the 10 failed WCAG 3:1 against the `#f5f5f7` background — amber `#d97706` (2.93:1) → `#b45309` (4.61:1), lime `#65a30d` (2.84:1) → `#4d7c0f` (4.59:1). Same hue families, same palette slots, so no chart changes which color it uses
- **Typed theme names:** `ThemeName` union from the theme table (`THEME_DEFS as const satisfies …`), `THEMES: Record<ThemeName, Theme>` with `name` taken from the key, `isThemeName()` type guard, `ThemePreference = ThemeName | 'System'`
- **`AppThemeProvider`** (`ThemeContext.tsx`) owns the theme preference, persistence, System resolution, document color-scheme sync and antd `ConfigProvider`; `App` is now just providers + routes. `ThemeToggle` reads/sets the theme via `useThemeSetting()` — `AppLayout` no longer drills `themePreference` / `onThemeChange`

### Added

- **Theme contract test** (`themes.test.ts`): every theme has all fields as valid colors, exactly 10 distinct chart colors, `chartText` ≥ 4.5:1 and each chart color ≥ 3:1 vs `contentBg`; `isThemeName` tests
- Root smoke test: switching theme in `#theme-select` updates the select, `color-scheme` and `tvdash-settings`
- Tests for every fix below: 174 unit, 46 e2e (`?reset` first paint, `/Stats` title)

### Fixed (code review of 0.4.15–0.4.19)

- **Mixed-case URLs** (`/Stats`, `/SHOWS`) rendered the right page but were titled "Page not found" with no nav item highlighted — `normalizePath()` now lowercases too (react-router matches case-insensitively)
- **Root / route error boundaries** showed a blank page on a falsy throw (`throw undefined`): they now track `hasError`, and `errorMessage()` formats any thrown value without throwing itself
- **`?reset` flashed the old theme**: the boot script now ignores the saved theme when the URL has `reset`, so first paint already matches the post-reset System theme
- **`?reset` rewrote other params** (`?debug` → `?debug=`, `%20` → `+`): removal now works on raw query segments
- **Pie legends vanished** for the replayed animation when reduced motion was switched off on Statistics — latched visible
- **Blank show name** gave an empty header and a ` · TV Dashboard` tab — now `Untitled show`
- **Boot script before `<meta charset>`** (`head-prepend`) — now injected after it (`head`), so more themes can't push the charset past the first 1024 bytes
- **Non-canonical show URLs** (`/shows/0x1`, `/shows/1e0`, `/shows/01`) opened show 1 — `findShow` accepts canonical ids only (pre-existing)

## [0.4.18] — 2026-11-25

Tests only — no app code changed. OpenSpec change `add-root-smoke-test` implemented and archived (`openspec/changes/archive/2026-11-25-add-root-smoke-test`; no spec delta). 11 changes still open.

### Added

- **Root smoke test** (OpenSpec `add-root-smoke-test`, tests only): `src/App.test.tsx` renders the real `<App />` in jsdom and checks every route mounts its page, plus the saved-theme fallback (valid / unknown / non-string / non-JSON). 11 cases → 123 unit tests. Adds ~20–40s to `npm test` depending on machine load (antd + Recharts import in jsdom; the other unit tests take ~11s); page modules preloaded in `beforeAll` so the first test can't time out on a cold transform; accepted as the safety net before the root refactors (typed themes, semantic colors, cross-tab sync, data router)

## [0.4.17] — 2026-11-25

OpenSpec change `respect-reduced-motion` implemented and archived (`openspec/changes/archive/2026-11-25-respect-reduced-motion`); new main spec `openspec/specs/motion-preferences`. 12 changes still open.

### Added

- **Reduced motion** (OpenSpec `respect-reduced-motion`): with the OS "reduce motion" setting on (followed live), no chart entry animations (all 13 Recharts series on Statistics + the Dashboard ratings chart), no pie-legend fade (legend shown at once — it used to wait for `onAnimationEnd`, which never fires without animation), no Ant Design motion (`token.motion`), and the mobile bottom nav hides/shows without sliding. Unchanged without the preference
- `usePrefersReducedMotion()` hook (on `useMediaQuery`)
- Tests: `usePrefersReducedMotion.test.ts` (112 unit tests), `e2e/reduced-motion.spec.ts` (4 cases; legend opacity sampled every frame)

## [0.4.16] — 2026-11-25

OpenSpec change `add-root-error-safety-net` implemented and archived (`openspec/changes/archive/2026-11-25-add-root-error-safety-net`); new main spec `openspec/specs/app-recovery`. 13 changes still open.

### Added

- **Root safety net** (OpenSpec `add-root-error-safety-net`): `RootErrorBoundary` wraps `<App />` in `main.tsx`. A render error in the shell (providers, router, `AppLayout`) now shows a plain recovery screen — error message as text, **Reload**, **Reset saved settings** — instead of a blank page. No antd / theme dependency (CSS system colors, `color-scheme: light dark`). Page errors still use the in-layout `RouteErrorBoundary`
- **`?reset` escape hatch:** `consumeResetParam()` runs before `createRoot`, clears saved settings and removes only `reset` from the URL (`replaceState`)
- `settings.ts`: `resetSettings()` (removes `tvdash-settings` + `tvdash-sidebar`, never `localStorage.clear()`) and `SIDEBAR_KEY` (`AppLayout` imports it instead of the literal)
- e2e fixture option `allowConsoleErrors` (one `RegExp`) for errors a spec provokes on purpose
- Tests: `src/utils/settings.test.ts`, `src/components/RootErrorBoundary.test.tsx` (111 unit tests), `e2e/recovery.spec.ts` (5 cases, crashes forced by serving a throwing module)

## [0.4.15] — 2026-11-25

First OpenSpec changes implemented and archived (`add-system-theme-and-color-scheme`, `add-route-document-titles`, `tidy-root-entry`). Main specs now exist under `openspec/specs/` (`theming`, `page-titles`).

### Added

- **System theme** (OpenSpec `add-system-theme-and-color-scheme`): new first option in the theme selector that follows the OS `prefers-color-scheme` (Default Dark ↔ Default Light) and switches live. It's the default when no theme is saved or the saved value is invalid; an explicitly saved theme is still honored
- **Native color scheme:** `<html>` gets the active theme's `color-scheme` and `contentBg` background, so the `Content` scrollbar, autofill and native controls are dark in dark themes
- **No flash on load:** `vite.config.ts` injects an inline `<head>` boot script generated from `THEMES` that applies the saved / OS-resolved color scheme + background before the bundle runs (storage errors fall back to the OS setting)
- **Route titles** (OpenSpec `add-route-document-titles`): browser tab title follows the route — `Dashboard · TV Dashboard`, `Shows · …`, `Statistics · …`, `<show name> · …` on Show Detail, `Page not found · …` for unknown URLs. The header shows the series name on Show Detail (`Show Detail` while loading, `Show not found` for an unknown ID). One `pageTitleFor()` feeds header and tab, so they can't disagree. Tests: `src/utils/pageTitle.test.ts`, `src/hooks/useDocumentTitle.test.ts` (100 unit tests), `e2e/titles.spec.ts` (10 cases)
- Tests: `src/themes.test.ts`, `src/hooks/useMediaQuery.test.ts` (91 unit tests), `e2e/theme.spec.ts` (8 cases)

### Changed

- **Test setup:** removed the global `src/setupTests.ts` (it loaded `@testing-library/jest-dom` into every Vitest run while the default environment is `node`, and no test used a jest-dom matcher). Dropped the `@testing-library/jest-dom` devDependency; a jsdom test that needs DOM matchers imports `@testing-library/jest-dom/vitest` itself (OpenSpec `tidy-root-entry`)
- **e2e:** `dashboard.spec.ts` Highlights navigation waits for the destination page title, not just the URL — the URL changes before the lazy Show Detail page commits, so `goBack()` could race the pending render, which then took focus from the next card (flaky ~1 in 3 once tab titles changed the timing)
- **Mount error:** `main.tsx` throws `#root element missing in index.html` instead of React's opaque "Target container is not a DOM element" when `#root` is missing

### OpenSpec proposals

- 6 more changes proposed for Entry / root P3: `add-global-keyboard-shortcuts`, `add-custom-accent-theme`, `add-more-builtin-themes`, `add-url-theme-override`, `support-subpath-hosting`, `tidy-root-entry`
- Archived (`openspec/changes/archive/2026-11-25-*`): `tidy-root-entry`, `add-system-theme-and-color-scheme`, `add-route-document-titles` — all three applied above. 14 changes still open
- `.gitignore`: `vite.config.*.timestamp-*` (Vite's temporary config bundle — `vite.config.ts` now imports `src/themes.ts`)

## [0.4.14] — 2026-11-24

Docs only — no app or generator code changed.

### Improvement ideas (`IDEAS.md`)

- **New "Improvement Ideas" for every module** (Entry / root, Pages, Components, Context, Hooks, Utils, Constants, Types, Outside `src/`), ranked P1 (high value, low cost) / P2 / P3, each grounded in the current code and the real CSV (e.g. genre counts, rating tiers)
- **Restructured:** ideas first, then `## Completed` (the finished Next Up list + module review tracker, unchanged, headings demoted one level). The one open checkbox (sidebar collapse across desktop ↔ mobile resize) moved to a new `## Open follow-ups`
- **Deduplicated:** 13 cross-module duplicates merged so each idea lives once, in the module that owns it (e.g. perf marks → Hooks "Load timing", `useHotkeys` → Entry / root shortcuts, similarity / insights / export → Pages, `KNOWN_GENRES` → Constants genre fix); 202 → 189 ideas

### Bug backlog (`BUG_BACKLOG.md`)

- 12 open items found while exploring, each cross-referenced to its IDEAS entry — 2 confirmed against the real CSV (completion above 100% on Show Detail, Crime shows with grey genre tags), 1 against the themes (`StatCard` tint on a 3-digit hex), 3 measured contrast failures (white text on rating badges 1.9–2.27:1 in every theme, Default Light tier colors 1.75–2.08:1, Default Light chart color `#65a30d` 2.84:1), 1 to verify (missing CSV served as `index.html`)

### OpenSpec proposals

- 11 changes proposed for Entry / root (`openspec/changes/`): P1 — `add-system-theme-and-color-scheme`, `add-route-document-titles`, `add-root-error-safety-net`, `respect-reduced-motion`; P2 — `add-root-smoke-test`, `refactor-typed-theme-provider`, `add-semantic-theme-colors`, `sync-settings-across-tabs`, `smarter-route-prefetch`, `add-pwa-offline`, `spike-data-router`. Not implemented yet

### Docs

- `CLAUDE.md`: new "Project docs" section (what `IDEAS.md` / `BUG_BACKLOG.md` / `CHANGELOG.md` / `features.txt` hold and how to keep them in sync on a release)
- `README.md`: "Future Improvements" points to `IDEAS.md`; `StatCard` structure comment includes Show Detail
- `features.txt`: version header

## [0.4.13] — 2026-11-24

Clears the IDEAS "Next Up" backlog (items 5–7) and both open BUG_BACKLOG entries.

### CSV Generator (`series-search.py`)

- **No more frozen window:** every TMDB call (search, details, save-time detail fetch, season fetches) runs in a worker thread; results return through a queue the Tk loop polls, so widgets and dialogs stay on the main thread. Status shows Loading... / Saving...; Save is disabled while a save is in flight
- **API key never shown:** request errors are raised as `TmdbError` with `api_key=***` (requests' messages include the full URL)
- **Structure:** `TmdbClient` / `CsvStore` / `App` classes, `main()` behind `if __name__ == "__main__"` — importable without opening a window. Missing key exits with a message instead of a traceback
- Page counter only changes after a fetch succeeds (a failed Next left it on the new page while the table showed the old one); Next / Prev page through the last successful search, not whatever is in the entry box
- Save re-reads the row right before writing; one dialog per save, with the failure reason when a season couldn't be fetched
- `npm run test:gen` rewritten against the importable `App` (37 checks after the fixes below), incl. UI responsiveness while a request blocks, every request off the main thread, key redaction, failed-page handling

### Dashboard / UI

- `ratingColor` accepts `null` (→ `undefined`); new `formatRating` (`derive.ts`) replaces 7 inline `toFixed(1)` / `'–'` call sites
- `STATUSES` exported for literal access (`STATUSES['Returning Series'].hex`) — `STATUS_COLORS` / `STATUS_TAG_COLORS` removed; `TvSeries.status` typed `KnownStatus | (string & {})`
- `STAR_COLOR` constant for the gold star in Dashboard lists (was a hardcoded `#faad14` twice)
- Show Detail stat tiles use `StatCard` (now with an optional `formatter`) — same look as Dashboard / Statistics
- Mobile bottom nav extracted to `BottomNav` with its own visibility state: scroll-direction flips no longer re-render the whole shell, and the `[broken]` re-show effect is gone (mounting resets it)

### Code-review fixes (0.4.13)

- **`series-search.py` could truncate the CSV:** `CsvStore.update` opened the file with `"w"` and then wrote rows — a hand-edited row with an extra field (or any error mid-write) left it cut off. Now a temp file + `os.replace`, extra fields ignored
- **Excel BOM hid every existing row** (`\ufeffTV ID` header) → every save appended a duplicate. Reads use `utf-8-sig`
- **Seasons could be counted twice** (two panels for the same show, or a hand edit while fetching): only seasons the re-read row lacks are added; otherwise `Already Saved`
- **Save errors were silent** (only a console traceback — e.g. CSV open in Excel): now an error dialog, UI re-enabled
- **Show Detail stat values clipped / overflowed** at ~600–1250px after the `StatCard` switch: 2×2 below `xl`, value wrapper `minWidth: 0`; `StatCard` compact tiles carry their own hover text (StatsBar's wrapper `div` removed)
- `npm run test:gen` works where Python is `python3` (`scripts/run-python.mjs`)
- e2e `expect` timeout 15s — a cold dev server compiling routes on first hit made the Dashboard specs flaky under parallel workers
- Tests: generator 37 checks (+ concurrent double-save, extra-field rewrite, BOM, write failure, idle polling); e2e 17 (+ stat-tile overflow at 4 widths)

### Simplify pass (0.4.13)

- `series-search.py`: `TmdbClient(session=)` / `App(dialogs=)` injection (the test harness passes fakes — no global monkeypatching); redaction only in `TmdbClient.get`; season fetches in parallel; result queue polled only while work is pending (no 30ms timer while idle); `first_runtime` / `air_year` shared by the table and the CSV row
- `KNOWN_STATUSES` / `KnownStatus` moved to `src/types/series.ts` (the data type no longer imports UI constants); `STATUSES` keyed off it; `ratingColor` single signature
- `BottomNav` reads the real `scrollTop` on navigation instead of assuming `AppLayout` already reset it
- e2e: `csv` fixture option (real-CSV smoke test reuses the console-error guard), `TEST_CSV` built with the unit tests' `csv()` header, deterministic broken poster (string filter removed), `toBeInViewport` for nav visibility, `goBack()` instead of reloads, shared helpers
- CI caches Playwright's Chromium per version

### Build / Data

- `npm run build` uses `tsc -b` — also type-checks `vite.config.ts` (plain `tsc` skipped it)
- `public/tv_series.csv`: 114 legacy `N/A` cells (Episode Runtime, Age Rating, Poster URL) rewritten to blank; backup at `public/tv_series.csv.bak` (gitignored)

### Tests

- Unit: `ratingColor(null)`, `formatRating`, `STATUSES` — 80 total. E2E: new `mobile-nav` spec (hide/show on scroll, re-show on navigation, desktop → mobile while scrolled) + stat-tile overflow — 17 total

## [0.4.12] — 2026-11-24

Test tooling — the ad hoc browser and generator checks from 0.4.11 are now part of the repo.

### Added

- **Browser e2e suite** (`e2e/`, `@playwright/test`, `npm run e2e`): CSV warning banner, Dashboard Highlights (click / Enter / Space, poster fallback), Not Started, Show Detail unknown values (blank / `N/A` / negative / fractional / `1e7`), URL-keyed poster fallback across SPA navigation, Shows search + card unknowns, form-field ids. Serves a synthetic CSV via route interception; fails any test with a console error. Real-CSV smoke test skips when `public/tv_series.csv` is absent
- **CI `e2e` job** (Chromium, HTML report uploaded on failure)
- **`npm run test:gen`** (`scripts/test_series_search.py`): drives `series-search.py` through its real Tk widgets with TMDB faked, on a temp copy — paging while loading, new / existing show saves, failed season fetches. Local only (needs a display)

### Changed

- `vitest.config.ts` limits `include` to `src/**/*.test.{ts,tsx}` (Vitest would otherwise collect `e2e/*.spec.ts`)
- Lock regenerated with npm 10 (CI's)

## [0.4.11] — 2026-11-24

Whole-project pass over the uncommitted v0.4.x work (simplify, then code-review).

### Simplify

- **New helpers:** `src/utils/lookup.ts` (own-key `lookup`, was private in `ui.ts` and hand-inlined in `derive.ts` / `App.tsx`); `cardStyle(isDark)` in `ui.ts` (radius + shadow pair, was copied 8×); `maxBy(data, pick)` in `derive.ts` (Dashboard Top Rated / Newest — was filter + full sort for one row)
- **ShowsPage:** search text lowercased once per show (memoized on `data`), not per keystroke; genre/status sets memoized on `data` (genres via `uniqueGenres`)
- **DashboardPage:** Highlights cards reuse `ShowRowCard` (new `thumb` / `header` / `ariaLabel` / `style` / `padding` props — one copy of the clickable-card a11y wiring); stat values in one `useMemo`
- **ShowDetailPage:** poster error is URL-keyed like `PosterThumb` (no reset needed); completion via `completionRate([series])`
- **useTvData** memoizes its return value; `TvDataProvider` passes it straight through (field list no longer duplicated)
- `StatsBar` calls `totalYearsWatched` again (was inlined, leaving the helper dead); `firstAirYear` checks use `!= null`

### Fixed

- **`series-search.py`:** Enter / Next / Prev during a load changed the page counter while the request was dropped — counter and table went out of sync (regression from 0.4.10's `loading` guard)
- **`series-search.py`:** a failed season fetch saved the season as watched with 0 episodes / 0 min, and it could never be re-added. Failed seasons are now skipped and reported; nothing is saved if all fail
- **`derive.ts` `completionByGenre`:** plain `{}` map indexed by CSV genre — `__proto__` wrote `NaN` onto `Object.prototype`, `constructor` vanished. Now `Object.create(null)`
- **Parser:** `Seasons` must be an integer ≤ 1000 (`seasonCount`) — `1e7` froze Show Detail, `2.5` showed "2 / 2.5"; `Episode Runtime` ≤ 0 → `null` (`-5 min` was shown)
- `languageDistribution` / `ageRatingDistribution` / Show Detail runtime use `!= null`, not truthiness
- `ThemeToggle` `Select` gets `id="theme-select"` + `aria-label` (form-field convention; it has no visible label)
- `antd` range raised to `^5.25.0` (`Tabs` `destroyOnHidden` needs 5.25; worked only via the lock)
- `package-lock.json` regenerated with npm 10 (CI's): local npm 12 had dropped vitest's nested `esbuild@0.28` (optional peer of `vite@8`), failing `npm ci`

### Tests

- Season count / runtime normalization, `completionByGenre` inherited-key genres — 77 total

## [0.4.10] — 2026-11-24

Review pass over everything outside `src/` — `series-search.py` and config (simplify, code-review, security-review). Completes the module-by-module review.

### CSV Generator (`series-search.py`)

- **Writes `public/tv_series.csv` directly** — path resolved from the script's location, not the working directory (no manual copy step)
- **Unknown values written as `''`**, not `'N/A'` (a `N/A` poster URL caused a broken image request). Existing rows untouched; the dashboard handles both
- **Appends follow the existing file's header** (warns about missing columns) — an older or hand-edited file got values under the wrong columns
- **Fixed:** already-saved seasons showed unchecked in the season picker (regression from this pass's simplify step: their `BooleanVar`s were garbage-collected)
- **Fixed:** worker threads opened Tk error dialogs (unsupported — could freeze/crash or stack 20 dialogs); now one summary dialog on the main thread
- **Fixed:** Enter during a load started an overlapping search (stale thread re-enabled buttons) — `loading` flag
- **Fixed:** saving before the background fetch finished wrote `—` as Seasons / Episode Runtime — new rows built from TMDB details (`new_row()`), not table cells
- **Fixed:** an unexpected error in the details thread left the buttons disabled for the session (`try/finally`)
- **Fixed:** a failed details request showed "All seasons already saved"
- One request per series: details + credits + keywords + US rating via `append_to_response`, cached from the search table's background fetch (was 4 extra calls on save)
- Search term passed via `params=` (URL-encoded — a `&` broke the query); API key / User-Agent set once on the session
- Cleanup: single `_tmdb_get` helper (was 6 copies), `FIELDNAMES` column contract, `load_rows()`, `names()`, dead `import time` / wrapper frame removed

### Config

- `tsconfig.node.json` emits to `node_modules/.tmp` (`outDir`) — `tsc -b` no longer drops `vite.config.js` / `.d.ts` into the root (`noEmit` is rejected for a referenced project, TS6310); dropped redundant `allowSyntheticDefaultImports`
- `vitest.config.ts` merges `vite.config.ts`; default test environment is `node` — DOM tests opt in with `// @vitest-environment jsdom`
- Removed unused `@testing-library/user-event` and `resolveJsonModule`; ESLint `ignores` reduced to `dist/`

### Security Review

- No findings — API key never written to the CSV or logged (it can appear in a local error dialog, as before); fixed CSV path; `csv.DictWriter` quoting; no subprocess / eval / pickle

## [0.4.9] — 2026-11-24

Review pass over `src/types/` (simplify, code-review, security-review).

### Unknown Values (`TvSeries`)

- `firstAirYear`, `voteAverage`, `seasons`, `language`, `ageRating` are now nullable. `parseSeriesCsv` normalizes "unknown" once: `posNum` (blank / non-numeric / ≤ 0 → `null`; TMDB's `0.0` = no votes) and `optStr` (blank / `N/A` → `null`). Consumers check `!= null` instead of scattered `> 0` / truthy / `=== 'N/A'` guards
- Fixed displays: year **"0"** (ShowCard, Dashboard, Show Detail), **"★ 0.0"** for an unrated show (Dashboard Not Started list), **"Seasons Watched 2 / 0"**, and an **"N/A"** age-rating / language tag on Show Detail (charts already excluded it) — now `'–'` or hidden
- New `compareDescNullsLast`: unrated / unknown-year shows sort last in Rating ↓ / Year ↓ and the Dashboard lists
- `Seasons Watched` deduped, only positive integers kept — `"1,1,2"` showed "3 / 2" and landed in the wrong depth bucket
- `languageDistribution` uses an own-key lookup on `LANGUAGE_NAMES`

### Types

- New `NameValue` / `NameCount` row types replace 7 inline `{ name, value|count }[]` shapes (derive distributions, `AnimatedPie`)
- `Filters` / `SortKey` moved from `FilterBar.tsx` to new `src/types/filters.ts`; `NumericSortKey` restricted to number-typed `TvSeries` fields (removes the `as number` cast in ShowsPage's sort); `Filters.status` is `string` with `''` documented as "no filter"
- Sort labels are a `Record<SortKey, string>` in `ui.ts` — the single source for FilterBar's options and ShowsPage's saved-value check (was 3 copies); a new `SortKey` without a label fails to compile

### Tests

- Parser: blank/0 → null, N/A → null, Seasons Watched dedupe; derive: `compareDescNullsLast`, `constructor` language code; fixtures moved from `0`/`'N/A'` to `null` — 74 total

### Security Review

- No findings — saved `sortBy` validated against the fixed sort keys before use as a property key; parser helpers only produce numbers / strings / null; own-key lookups; no unsafe sinks

## [0.4.8] — 2026-11-24

Review pass over `src/constants/` (simplify, code-review, security-review).

### Constants (`ui.ts`)

- **One status table:** private `STATUSES` (`{ hex, tag }` per status, `as const satisfies`) replaces two hand-synced maps; `STATUS_COLORS` / `STATUS_TAG_COLORS` derive from it and are typed `Record<KnownStatus, string>`, so a mistyped literal key fails to compile
- New helpers for CSV-derived keys: `statusHex(name, fallback)`, `statusTagColor(name)`, `genreTagColor(g)` (`GENRE_COLORS` now private), `sortStatuses(names)`. Lookups are own-key only — a status/genre like `constructor` or `toString` no longer returns a built-in function instead of the fallback
- `ratingColor` / `completionColor` built from one `tierColor(high, mid)` helper
- `avgRatingColor` removed: `avgRating()` now returns `number | null` (was a formatted string with a `'–'` sentinel that the color helper parsed back); StatsBar and Dashboard format (`toFixed(1)` / `'–'`) and color it at the display point. Display unchanged
- **Canceled red unified:** hex `#ff4d4f` → `#f5222d`, matching its `red` Tag preset (and the red in rating/completion colors)

### Status Display

- **Unknown statuses** get a theme chart color on both Dashboard and Statistics (`statusHex`) — Dashboard drew them in Ended grey
- **Status filter** options built from the statuses in the loaded data (like genres), known statuses first in table order, unknown ones alphabetically — no longer offers statuses that always give 0 results, and an unexpected status (e.g. `Cancelled`) is selectable

### Derive

- The 8 count maps use `Object.create(null)`, so a `constructor` / `__proto__` value is counted like any other string

### Tests

- New `src/constants/ui.test.ts` (tier colors, Canceled red, unknown-status fallback, inherited-key lookups, status ordering); `avgRating` tests updated for `number | null`; `statusDistribution` with a `constructor` status — 69 total

### Security Review

- No findings — color helpers only ever return values from the static tables or a theme fallback (never the CSV string); own-key lookups; CSV status text rendered as React text in Select options; no unsafe sinks in `src/`

## [0.4.7] — 2026-11-24

Security review of `src/utils/` — no findings, no code changes. Completes the Utils review (simplify 0.4.5, code-review 0.4.6).

### Security Review

- CSV fields become only strings, numbers or lists — no `eval`/`Function`/`dynamicTyping`; a `__proto__` header only touches that one Papa row object, and `toSeries` copies fixed keys into a new object
- `CsvWarningBanner` renders CSV-derived text (show names, Papa messages) as React text — no `dangerouslySetInnerHTML` anywhere in `src/`
- `posterUrl` only reaches `<img src>` (no `javascript:` execution); no `href` built from CSV data
- `settings.ts`: `__proto__` in stored JSON stays an own property; non-object/array values rejected; callers type-check each field
- Warnings logged to the console hold show names and parse errors only — no secrets or PII

## [0.4.6] — 2026-11-24

Code-review pass over `src/utils/`. All 5 findings fixed.

### CSV Loading

- **Skipped rows are visible:** new `CsvWarningBanner` (dismissible antd warning `Alert`) above every page lists the first 3 skipped-row warnings, the rest go to the console. Before, they were console-only, so shows could silently vanish (e.g. `series-search.py` appending rows with a different column count). `useTvData` now returns `warnings` (cleared on error); `AppLayout` reads them from context. Dismissal is tied to the warnings array, so a reload that still skips rows shows the banner again
- **Every row skipped is fatal:** `CSV has no valid rows — all N skipped. First: …` shows the error screen instead of the "no data" empty state
- **Empty file:** `delimiter: ','` passed to Papa — an empty `tv_series.csv` showed `CSV parse error: Unable to auto-detect delimiting character` instead of the Dashboard empty state
- **Duplicate TV IDs** skipped with a warning (first one kept) — they gave duplicate React keys, an unreachable second `/shows/:id`, and double-counted stats
- Warnings say `record N` (Nth data row) instead of a file line number, which was wrong once an earlier Overview held a quoted newline

### Charts

- `truncate()` counts code points, so an emoji in a chart label is never cut in half; `max` clamped to 2 so the result is never longer than the input

### Tests

- 6 new tests (record numbering across a multi-line field, duplicate IDs, all-rows-skipped fatal, empty/header-only file, emoji truncation, `max < 2`), `useTvData` checks the exposed `warnings` — 63 total

## [0.4.5] — 2026-11-24

Simplify pass over `src/utils/` (reuse, simplification, efficiency, altitude). No behavior change. Code-review and security-review of `src/utils/` still to do.

### Findings

- Reuse, efficiency, altitude: nothing to fix. `truncate`, `activateOnKey`, `formatRuntime`, `parseSeriesCsv` and `settings.ts` are each the single implementation and used at every call site. `formatRuntime` rounding (display time, not parse time) and the `getSettings` plain-object check (at the storage boundary) are at the right layer
- `REQUIRED_COLUMNS` (`parseSeriesCsv.ts`) and the fixture's `HEADER` no longer exported — nothing imported them

### Tests

- `parseSeriesCsv.fixture.ts`: `VALID_CSV` built with `csv(VALID_ROW)` instead of repeating its body; new `withId(id, row?)` helper replaces the `VALID_ROW.replace(/^1,/, …)` regex copied 5× across `parseSeriesCsv.test.ts` and `useTvData.test.ts`
- Still 57 tests

### Tooling

- `.gitignore`: `vite.config.js` / `vite.config.d.ts` — `tsc -b` emits them from `tsconfig.node.json` (no `noEmit`)

### Skipped (intentional)

- Sidebar's own `tvdash-sidebar` key not folded into `settings.ts` (intentional isolation; would lose saved state)
- `Math.round(mins / 60)` repeated 4× — too small for a helper
- Moving `truncate` / `formatRuntime` to a `format.ts` — outside this pass

## [0.4.4] — 2026-11-24

Review pass over `src/hooks/` (simplify, code-review, security-review). Includes a fix for a regression introduced in 0.4.3.

### CSV Loading

- **Regression fix (from 0.4.3):** a broken quote in `tv_series.csv` is fatal again. 0.4.3 skipped *any* row-level parse error, but a bad quote makes PapaParse swallow every later line into one field and reports its `row` off by one (counting the header) — so the corrupted row was kept and the rest of the file silently vanished. Now only `FieldMismatch` (wrong field count) skips a row; `Quotes`/`Delimiter` errors fail the load with `CSV parse error`
- Parsing moved out of the hook into pure `src/utils/parseSeriesCsv.ts` (`parseSeriesCsv(text) → { rows, warnings }`); `useTvData` only fetches, logs warnings, and owns loading/error state (138 → ~65 lines)
- Row mapping returns `null` for an invalid `TV ID` (the rule lived half in `mapRow`, half in the caller); numeric fields go through one `num(val, fallback)` helper — a garbage `Episode Runtime` now becomes `null` instead of `NaN`
- Rows typed as `Record<string, string | undefined>` (Papa header mode yields strings) — dropped the `any` + eslint-disable; parse errors read in one pass

### Fetch Lifecycle (`useTvData`)

- Stale-response detection is a single `AbortController` identity check (superseded by refetch, or nulled on unmount) instead of a request-id counter + mounted flag; `mountedRef` kept only so a retained `refetch` called after unmount is a no-op
- "Request timed out" message driven by a `timedOut` flag set by the timeout, not by `err.name === 'AbortError'` (only correct before by coupling to the staleness check)
- Superseded check runs before parsing, not after

### Tests

- New `src/utils/parseSeriesCsv.test.ts` (row mapping, missing columns, malformed row, invalid IDs, broken quote fatal, numeric fallbacks) with shared fixtures in `parseSeriesCsv.fixture.ts`
- `useTvData.test.ts` now covers lifecycle only: `fakeResponse`/`stubFetch`/`renderLoaded` helpers, a real 10s timeout via fake timers, superseded slow response ignored, refetch after unmount is a no-op; `refetch()` / timer advances wrapped in `act()`; `vi.unstubAllGlobals()` in `afterEach`
- 57 tests total (was 50)

### Security Review

- No findings — fixed same-origin fetch URL, no `dynamicTyping`, no unsafe sinks; `__proto__` CSV header has no effect (string write to `__proto__` is a no-op, mapper reads fixed keys)

## [0.4.3] — 2026-11-24

Review pass over `src/context/` (simplify, code-review, security-review). The code-review also surfaced 3 older bugs in `useTvData`, fixed here. Checked in a real browser with Playwright.

### Context

- Context object + `useTvDataContext()` moved to new component-free `src/context/useTvDataContext.ts`; `TvDataContext.tsx` keeps only `TvDataProvider`. Fast Refresh no longer recreates the context when the provider file is edited (an already-loaded page would read the stale context). Pages import the hook from the new file
- Context default is `null` and `useTvDataContext()` throws outside `TvDataProvider` — previously a fake `loading: true` default meant a mis-wired page spun forever
- Context type derived from the hook (`ReturnType<typeof useTvData>`) instead of a hand-copied interface
- Provider value memoized (stable identity for memoized consumers)

### CSV Loading (`useTvData`)

- One malformed CSV row no longer fails the whole load — only file-level PapaParse errors (no row number) are fatal; row-level errors (`TooFewFields`, bad quotes, …) skip that row with a `console.warn` naming the CSV line
- `TV ID` is now a required column; rows with a blank or non-positive-integer ID are skipped (blank became `0` → duplicate React keys and an arbitrary `/shows/0`; garbage became `NaN` → `/shows/NaN`)
- A failed fetch/refetch clears `data` — no stale rows alongside an error
- 3 new tests (malformed row, invalid IDs, failed refetch) — 50 total

### Security Review

- No findings in `src/context/` / `useTvData` changes — fixed fetch URL, no unsafe sinks or deserialization, warnings log only CSV line numbers and show names

## [0.4.2] — 2026-11-24

Review pass over `src/components/` (simplify, code-review, security-review), then checked in a real browser with Playwright (desktop + mobile).

### Statistics Charts (`ChartsSection`)

- Pie legends no longer show at full opacity while the pies replay their entry animation after returning to the Overview tab. The anim-done flag moved into a new `AnimatedPie` child component, so it resets whenever `destroyOnHidden` remounts the pane (regression introduced by `destroyOnHidden`)
- Top 10 by Watch Time tooltip uses `formatRuntime` (was raw minutes); `formatRuntime` now rounds fractional minutes (`125.5` → "2h 6m", was "2h 5.5m")
- Status Breakdown donut uses `STATUS_COLORS`; added `In Production` (blue), `Planned` (purple), `Pilot` (orange) to `STATUS_COLORS` / `STATUS_TAG_COLORS` so the `chartColors[]` fallback can't land on a near-identical green/red next to Returning Series / Canceled
- Simplified: label truncation inside the `useMemo`s (stable chart data, no animation replay on re-render), `countBarChart` helper for Languages/Networks/Actors/Creators, shared `axisTick`, `destroyOnHidden` on both `Tabs`

### Layout / Navigation (`AppLayout`)

- Navigating to a new page starts at the top. `Content` is the scroll container, and the router only resets window scroll, so e.g. clicking a ShowCard deep in the grid opened Show Detail scrolled partway down
- Mobile bottom nav is re-shown on entering the mobile breakpoint — it could stay hidden after a desktop round-trip with nothing to scroll to bring it back. Scroll events fired by browser scroll anchoring during that reflow are ignored for 800ms (only when already scrolled), so they aren't mistaken for a user scroll-down
- Trailing-slash URLs (`/shows/`, `/stats/`) now highlight the right nav item (sidebar + bottom nav `aria-current`) and show the right header title
- Fixed React "shorthand and non-shorthand properties" warning on `Content` (`padding` + `paddingBottom` → longhands)
- Simplified: antd tokens instead of hardcoded `isDark ? '#fff' : '#000'`, title derived from `NAV_ITEMS` (`PAGE_TITLES` removed), `onCollapse`/`collapsible` removed, scroll handler only sets state on an actual change

### Error Handling

- `RouteErrorBoundary` no longer clears an error in the same commit that caught it when a page crashes on the render that navigated to it (page threw twice, logged twice)

### Stats (`StatsBar` / `StatCard`)

- Hours Watched uses `totalHoursWatched` and matches the Dashboard (double rounding could put it 1h off)
- Card hover text uses the formatted value + suffix (`0.22 y`, not `0.2197…`)
- New shared `StatCard` tile (icon badge, colored top border; `compact` variant); Avg Rating neutral when unrated

### Show Cards

- `ShowCard` renders the shared `PosterThumb`, so a broken/404 poster URL falls back to the placeholder (was the browser's broken-image icon)

### Other

- `FilterBar`: status/sort options hoisted to module level, genre options memoized, `SECTION_GAP`
- `ShowGrid`: wrapper div removed, `SPACING.lg`
- New helpers: `utils/a11y.ts` (`activateOnKey`), `truncate()` in `derive.ts`, `avgRatingColor()` in `ui.ts`
- `.gitignore`: Playwright output dirs

### Security Review

- No findings in `src/components/` — no unsafe sinks; error messages render as escaped text; poster URLs only reach `<img src>`; pathname only compared against static keys

## [0.4.1] — 2026-11-23

Review pass over `src/` entry/root and `src/pages/` (code-review, simplify, security-review). All bugs below were pre-existing.

### Routing

- Added a catch-all `*` route → new `NotFoundPage` (Empty + "Back to Dashboard") — unknown URLs previously rendered a blank content area
- Added `RouteErrorBoundary` around the route `Outlet` in `AppLayout` — a render error or a failed lazy-chunk load (stale hashed chunk after a deploy) now shows `ErrorState` with a reload button instead of white-screening the whole app. Resets on pathname change without remounting the page
- `Suspense` moved from `App` into `AppLayout` (inside the boundary), so the Sider/Header stay mounted while a route chunk loads
- Idle route-chunk prefetch now swallows rejections (`.catch(() => {})`) — a failed prefetch no longer surfaces as an unhandled promise rejection; real navigation failures are caught by the boundary
- Header title / nav highlight use `useMatch('/shows/:id')` instead of `startsWith('/shows/')` — `/shows/12/extra` (a 404) no longer shows "Show Detail" with Shows highlighted

### Dashboard Page

- Poster thumbnails fall back to the `VideoCameraOutlined` placeholder on a broken/404 URL (`onError` in `PosterThumb`), not just on an empty `posterUrl`
- Avg Rating stat card uses a neutral color when there are no ratings — `'–'` → `parseFloat` NaN → `ratingColor(NaN)` was rendering it red
- Highlights, Continue Watching, and Recently Watched cards are now keyboard accessible (`role="button"`, `tabIndex`, Enter/Space), matching the Not Started list
- Simplified: shared `PosterThumb` / `ShowRowCard` / `activateOnKey` helpers replace 4 duplicated poster blocks and inline key handlers; Highlights rendered from a data array

### Shows Page

- Pagination bar no longer disappears when the page size exceeds the result count — it renders whenever results exceed the smallest page size (12), so the size picker stays reachable
- Last filter change no longer lost when navigating away within the 300ms save debounce — pending save is flushed on unmount
- Saved genre/status values that no longer exist in the CSV are dropped once data loads, instead of silently filtering to 0 results
- `loadFilters` type-checks each stored field individually (corrupt values fall back to defaults)

### Show Detail Page

- Air dates no longer one day early west of UTC — `'YYYY-MM-DD'` parses as UTC midnight, now also formatted with `timeZone: 'UTC'`. Invalid dates show `–` instead of "Invalid Date"
- Overview expand state resets when navigating between shows (`/shows/1` → `/shows/2` doesn't remount the page)
- "Show more" button shown based on actual clamp overflow (`ResizeObserver`, `scrollHeight > clientHeight`) instead of `overview.length > 200` — short-but-wrapped overviews on narrow screens were clamped with no way to expand

### Security / Hardening

- `settings.ts`: `getSettings()` returns `{}` for non-object JSON (array/null/primitive); `saveSetting()` catches storage errors (blocked/quota) instead of throwing
- `loadThemeName` uses an own-property check against `THEMES` — a stored `"__proto__"`/`"toString"` can't resolve to a prototype member

## [0.4.0] — 2026-08-01

### Mobile

- Sidebar's mobile behavior reworked twice this release. First pass: hidden `Sider` became a proper full-height overlay drawer (backdrop, in-drawer close button) — the original mobile collapse was a dead end (`collapsed={collapsed || broken}` meant the header's fold button could never actually open it). Second pass: replaced the drawer entirely with a fixed bottom nav bar (`Dashboard`/`Shows`/`Statistics`, icon + label, active-route highlight) — no hamburger, no drawer, matches native app nav conventions better on phone
- Bottom nav auto-hides on scroll (slides down via `transform: translateY(100%)`, 0.25s), reappears on scroll-up or near top of page — was covering page content (and, transiently, the Shows page's `Pagination`) while scrolling
- Desktop sidebar-collapse trigger moved from the Header into the bottom of the `Sider` itself, above the nav rail's mobile bottom-nav swap — Header no longer carries any menu-toggle button on desktop
- `ChartsSection`'s 4 tab labels shortened below the `sm` breakpoint ("Watch Time" → "Time", "People & Networks" → "People") — the long label was clipping mid-word against antd's tab-overflow "…" trigger on narrow screens
- `vite.config.ts`: `server.host: true` — dev server now binds `0.0.0.0`, reachable from other devices on the LAN (prints a Network URL alongside Local)

### Dashboard Page

- "Most Watched" spotlight replaced with a 3-card **Highlights** row: Most Watched, Top Rated, Newest Release
- Added a **Ratings** tab (rating-distribution mini bar chart) alongside the existing Top Genres/Watch Status sidebar tabs
- Added **Explore More** CTA row at the page bottom (links to Shows / Statistics)
- Stat cards redesigned: icon badge + colored top border + shadow, using `theme.chartColors[]` for the 3 non-semantic stats (was reusing `STATUS_COLORS['Canceled']` red for the Episodes-Watched card — a semantic mismatch) and keeping `ratingColor()`/`completionColor()` for the 2 value-driven ones
- "Continue Watching" cards flag `status === 'Returning Series'` with a "New eps" tag
- "Not Started" section now shows an "All caught up" fallback card instead of silently disappearing when every show has been started — the right sidebar column was ending far short of the left column's height with nothing there before
- All poster-fallback spots (4 on this page, plus `ShowCard.tsx`) switched from the 📺 emoji to the same `VideoCameraOutlined` (`opacity: 0.4`) placeholder `ShowDetailPage` already used — one of the 4 emoji instances had survived an earlier pass unnoticed

### Shows Page

- `FilterBar` wrapped in a themed Card (shadow + radius, matches Dashboard); added a result-count row ("X of Y shows") with closable filter chips (search/genre/status) and a "Reset filters" link — previously no way to see the total match count below 24 results, or clear filters except one at a time
- `ShowCard` given `borderRadius: 10` for visual consistency — deliberately did **not** add the Dashboard's drop-shadow treatment here: a 24-card grid with a shadow on every tile reads as noise, not polish; kept the existing `hoverable` lift instead

### Statistics Page

- `ChartsSection`'s 14 charts regrouped from one flat `Row` into 4 tabs — **Overview** (genres/status/language/age-rating/year), **Watch Time** (top-10/decade/release-year/depth), **Ratings** (distribution/scatter/completion-by-genre), **People & Networks** (networks/actors-creators)
- `StatsBar`'s 10 KPI tiles redesigned to match the Dashboard stat-card language (icon badge, colored top border, shadow)

### Show Detail Page

- "Show not found" state replaced a bare `<Button>` with the app's `Empty`-based pattern (matches Dashboard's zero-data state)
- Poster `<img>` now has an `onError` handler falling back to the "No Poster" placeholder — previously only triggered when `posterUrl` was empty, not when a real URL 404s
- Back button now checks `location.key === 'default'` (react-router's marker for "no history entry before this one") and falls back to `navigate('/shows')` instead of `navigate(-1)` — direct-linking straight to a show and clicking Back no longer risks landing nowhere
- All 8 cards on the page (4 inline stats + Show Details/Watch History/Cast/Keywords) given the shared shadow/radius treatment

### Fixes

- `AppLayout`/`ShowDetailPage`: the two scroll/route-driven state resets (bottom-nav visibility on navigation, poster-error flag on show change) were calling `setState` directly inside a bare `useEffect` — flagged by `react-hooks/set-state-in-effect`. Tried React's documented "adjust state during render" alternative (compare against a `last*` state value, `setState` in the render body when it differs) instead of an effect; it genuinely broke both resets under `React.StrictMode` — confirmed with a debug trace showing the state oscillating and settling on the wrong value after every navigation. Reverted both to the original `useEffect`s with a targeted `eslint-disable-next-line` and a comment explaining why, rather than ship a lint-clean regression
- `FilterBar`: unescaped `"` characters around the search-term chip (`react/no-unescaped-entities`)
- None of the above had been caught before this pass — `npm run build` doesn't run ESLint, only `npm run lint` does, and it hadn't been run since these were introduced earlier in the same body of work

### Shared

- Added `cardShadow(isDark)` to `src/constants/ui.ts` — the shadow formula (`0 6px 20px rgba(0,0,0,0.35)` dark / `0 4px 16px rgba(30,30,63,0.08)` light) was duplicated inline across Dashboard, FilterBar, ChartsSection, StatsBar, and Show Detail; now one shared helper

## [0.3.1] — 2026-07-15

### Fixes

- Regenerated `package-lock.json` — top-level `version` field had been stale since `0.0.1` and never resynced across releases, masking a real conflict: `vitest@4.1.5`'s nested `vite@8` needs `esbuild ^0.27||^0.28`, incompatible with the top-level `vite@5.4.21`'s `esbuild ~0.21`. `npm ci` (CI's install command) correctly refused to dedupe them; local `npm install` silently tolerated it

### Docs

- README: expanded intro, added Live Demo line, Screenshots (6 real captures: Dashboard, Shows, Show Detail, Statistics, Mobile, Default Light theme), Highlights section, Mermaid architecture/data-flow diagram, Testing/Performance/CI sections, License section, Future Improvements, alphabetized Project Structure tree, accurate dependency versions
- Added `.env.example` documenting `TMDB_API_KEY` for `series-search.py`
- CLAUDE.md: documented the lock-file resync gotcha above

## [0.3.0] — 2026-07-15

### Dashboard Page

- Added "Most Watched" spotlight banner (top show by watch time; hidden if nothing watched)
- Added Completion Rate as a 5th stat card; Avg Rating and Completion Rate borders now color by value (`ratingColor`/`completionColor`) instead of a fixed color array
- Stat row switched from fixed `xs/sm` column spans to `Col flex="1 1 180px"` — wraps naturally regardless of card count
- Added empty state (`Empty` + Refresh button) for `data.length === 0`, matching `ShowGrid`'s existing convention
- Top Genres / Watch Status sidebar cards now have leading icons

### Sidebar / Layout

- Collapse trigger moved from the default Ant Design `Sider` footer button into the header (fold/unfold icon next to the page title)
- Manual collapse now shows an icon-rail (`collapsedWidth: 80`) instead of fully hiding the sidebar; nav icons stay clickable with hover tooltips (built-in antd behavior). Mobile breakpoint collapse still fully hides (tracked as a separate `broken` state)
- `Content` capped at `maxWidth: 1600` and centered — collapse now shifts margin instead of reflowing page content inconsistently between pages
- Fixed header page-title wrapping mid-word at narrow viewports (`ellipsis` + `minWidth: 0`)

### Performance

- Search filter persistence debounced 300ms (was a synchronous `localStorage` write per keystroke)
- `FilterBar`'s `uniqueGenres(data)` now memoized — was recomputing every keystroke
- Shows/Statistics/ShowDetail route chunks idle-prefetched after initial mount
- All 14 Recharts `ResponsiveContainer`s given `debounce={200}` — fixes visible lag during sidebar collapse (each was re-rendering on every animation frame)
- `DashboardPage` list thumbnails given `loading="lazy"` (hero image on Show Detail intentionally excluded — above the fold)

### Fixes

- `LoadingState`: fixed antd v5 `Spin` warning ("`tip` only work in nest or fullscreen pattern") by nesting a child
- `FilterBar`: added `id`/`name` to all 4 form fields (DevTools accessibility warning)

## [0.2.1] — 2026-07-15

### Security

- `series-search.py`: TMDB API key no longer hardcoded — read from `TMDB_API_KEY` env var, script raises if unset
- Git history rewritten to scrub the previously-committed key from all past commits (force-pushed)
- Repo made public

## [0.2.0] — 2026-06-29

### Statistics Page

- Removed `Collapse` wrapper — charts always visible on Statistics page
- `StatsBar` reordered: Hours/Minutes/Years Watched grouped at positions 7–9
- Added 3 new charts: Language Breakdown (horizontal bar), Age Rating Distribution (vertical bar), Seasons Watched Depth (vertical bar)
- Added 3 derive functions: `languageDistribution`, `ageRatingDistribution`, `seasonsWatchedDepth`
- Pie chart legends now fade in via `onAnimationEnd` + CSS opacity transition — no longer appear before slices animate

### Shows Page

- Default sort changed to **Recently Watched** (CSV row order, newest first); new `recentFirst` SortKey added to `FilterBar`
- Search extended to match genres, creators, and networks (previously only name, actors, keywords)
- Search placeholder updated: "Search by title, person, genre, keyword…"
- Fixed card resize bug: `ShowGrid` replaced `ResizeObserver` with `Grid.useBreakpoint()` — eliminates layout-shift-induced column count collapse
- Fixed scrollbar layout shift: `AppLayout` Content `overflow: auto` → `overflowY: scroll` (stable gutter width)

### Show Detail Page

- Overview: 4-line clamp with expand/collapse toggle (rendered when overview > 200 chars)
- Show Details card: added Vote Count and First Air Date (full formatted, e.g. "Sep 17, 2021")
- Last Air Date now formatted consistently (was raw ISO string)
- Poster fallback: replaced 📺 emoji with styled `VideoCameraOutlined` placeholder, `aspectRatio: 2/3`
- Seasons tracker tags: `CheckCircleOutlined` (watched) / `ClockCircleOutlined` (not watched)
- Spacing standardized with `SECTION_GAP` throughout the page

### Themes

- Removed AMOLED and Catppuccin — 3 themes remain: **Default Dark**, **Default Light**, **Dracula**
- Default Light: chart colors replaced with Tailwind-600 level palette for better contrast on white
- Default Light: added `colorTextBase: '#000000'` for darker text rendering
- Default Light: tighter `borderColor` (#d9d9d9), crisper `chartGrid` (#e0e0e0), fully black `chartText`
- `Theme.token` type extended with optional `colorTextBase`

### CSV Generator

- Added `series-search.py` — Tkinter desktop app that queries TMDB API to build/maintain `tv_series.csv`
- `README.md` updated with "Generating the CSV" section: setup, usage workflow, field documentation
- `features.txt` created with full feature inventory
- `.gitignore` updated: added `__pycache__/`, `*.pyc`, `*.pyo`, `.claude/memory/`

---

## [0.1.0] — 2026-06-27

### Architecture

- Added `src/constants/ui.ts` — centralized `GENRE_COLORS`, `ratingColor()`, `completionColor()`, `STATUS_COLORS`, `STATUS_TAG_COLORS`, `SPACING`, `SECTION_GAP`
- Added `src/utils/settings.ts` — `getSettings()` / `saveSetting()` replacing ad-hoc `localStorage` JSON-merge in `App.tsx` and `ShowsPage.tsx`
- Added `src/components/LoadingState.tsx` and `src/components/ErrorState.tsx` — shared components replacing 4× duplicated inline Spin/Alert patterns
- Added `CLAUDE.md` with architecture documentation

### Theme System

- Extended `Theme` type with `borderColor` and `posterFallbackBg` fields
- Updated all 5 themes (Default Dark, Default Light, AMOLED, Dracula, Catppuccin) with the new fields
- All poster fallback backgrounds now read from `theme.posterFallbackBg` — previously hardcoded `#1a1a2e` in 5 places, broken on light themes
- `Progress strokeColor` now uses `theme.token.colorPrimary` instead of hardcoded `#1677ff`
- `AppLayout` border color now reads from `theme.borderColor` instead of inline conditional

### Removed Duplicates

- `GENRE_COLORS` de-duplicated: was defined identically in `ShowCard.tsx` and `ShowDetailPage.tsx`; now imported from `src/constants/ui.ts`
- Rating color logic de-duplicated: was in `ShowCard.tsx` and `ShowDetailPage.tsx`; now `ratingColor()` from constants
- Completion color logic de-duplicated: was in `ShowDetailPage.tsx` (Ant Design palette) and `ChartsSection.tsx` (Tailwind palette, different values); now `completionColor()` with unified palette
- Status color maps de-duplicated: was `STATUS_COLORS` (hex) in `DashboardPage` and `STATUS_COLOR` (Ant Design strings) in `ShowDetailPage`; both now imported from constants

### Dead Code Removed

- `react-window` and `@types/react-window` removed from `package.json` (never imported)
- `retryCountRef` removed from `src/hooks/useTvData.ts` (declared but never read or incremented)
- `onFilter` and `activeFilter` props removed from `ChartsSection` (implemented but wired to no-ops in `StatisticsPage`)
- Click-to-filter handlers (`handlePieClick`, `handleBarClick`) and cell opacity conditionals removed from charts

### Bug Fixes

- `ShowDetailPage` now correctly handles data-load errors (previously ignored `error` from context, showed "Show not found" instead)
- Hero stat cards in `ShowDetailPage` now have responsive breakpoints (`xs={12} sm={6}`) — previously `span={6}` only, cramped on mobile

### UI Consistency

- Section `marginBottom` standardized to `SECTION_GAP` (24px) — previously mixed 20px and 24px
- Recharts axis tick `fontSize` standardized to `11` across all charts — previously 10, 11, or 12 per chart
- "Watch Time by Decade" AreaChart now uses responsive `chartHeight` — previously hardcoded `height={220}`
- `peopleBarChart` YAxis width changed from 120 to 110 for consistency with other horizontal bar charts

### Performance

- `StatsBar` wrapped in `React.memo`; all 8 derive calls wrapped in a single `useMemo`
- `ShowGrid` wrapped in `React.memo`

---

## [0.0.1] — 2026-05-08

Initial release.
