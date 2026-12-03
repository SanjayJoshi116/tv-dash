# IDEAS

Open improvement ideas per module. Bugs live in [BUG_BACKLOG.md](BUG_BACKLOG.md). Shipped work is in [CHANGELOG.md](CHANGELOG.md) and `openspec/changes/archive/`; shipped ideas are removed from this file.

_Last updated 2026-12-03 (v0.4.153): 0.4.148–0.4.152 (`es2023-lib`, `readonly-data`, `null-unknown-strings`, `branded-tv-id`, `typed-routes`) applied and verified (lint, unit 103 files / 1597 tests, build, targeted e2e 204 / 204 after rerunning 3 load failures), archived (no delta specs); 0.4.153 = their code-review fixes; 8 Types changes still open, planned 0.4.154–0.4.161. 13 Types changes proposed (`openspec/changes/`), planned 0.4.148–0.4.160; each idea leaves this file when its change ships. Constants and Utils sections closed (all shipped; see CHANGELOG.md). Test coverage: 1597 unit (103 files), 327 + 5 PWA + 9 sub-path e2e at the last full run (+7 e2e cases since: 2 quick-switcher, 3 Shows did-you-mean, 2 `rating-tiers` — run in targeted batches, not yet in a full `npm run e2e`), 38 generator checks._

## Open follow-ups

- [ ] Unit-test wall-time budget (left from `add-page-tests` task 1.3) — latest full run (0.4.131): ~203 s for 95 files / 1467 tests (0.4.124: ~209 s for 93 / 1438; 0.4.119: ~186 s for 92 / 1417; 0.4.111: ~131 s for 89 / 1374 — the machine was busier, but property tests and the summary equivalence test add a few seconds) (0.4.87 baseline: 165 s for 84 / 1268; most of it is jsdom + antd / Recharts imports). `App.test.tsx` can hit its 15 s per-test limit when the machine is busy. Still open: measure the per-page test files' share and consolidate them if they cost more than ~15s.

- [ ] Dashboard Continue Watching / Not Started leave dropped shows out (v0.4.71), but their **View all** links (`showsLink({ progress })`) still list them — there's no "not dropped" filter, so the card and its list can disagree. Add a `Mine` value (e.g. `notDropped`) or a "Hide dropped" toggle on Shows, and have those View all links set it (the mismatch itself is tracked in BUG_BACKLOG.md).

- [ ] **Mixed line endings before the header** (left by the 0.4.132 review fixes) — a file whose leading empty line ends in CRLF but whose rows use LF still fails to load ("missing required columns"): Papa picks the newline from the first line break it sees. Same before 0.4.125. Detect the newline from the first non-empty line (or strip leading empty lines before Papa) and pass it as `newline`; add a `parseSeriesCsv.test.ts` case.

- [ ] **Links inside listbox options** (0.4.129 / 0.4.132) — the quick switcher and the Shows search suggestions put a `ShowLink` (`tabIndex={-1}`) inside `role="option"`. ARIA makes an option's children presentational, so axe may report nested interactive content. Add an a11y scan (e.g. `@axe-core/playwright` on both popups) and, if it flags them, find a pattern that keeps new tab / copy link and passes.

- [ ] **Quick switcher: every row a real link** — actor, creator and "Search all" rows still open via `navigate`; rendering them as links to `showsLink({ q })` would let a search open in a new tab too (same click / modifier rules as the show rows, 0.4.132).

## Improvement Ideas

New-feature / out-of-the-box ideas per module (not bugs). P1 = high value, low cost · P2 = worth doing · P3 = nice-to-have / experimental. Each idea is listed once, in the module that owns it; related ideas elsewhere point to it.

### Types (`src/types/`)
Scope: `series.ts` (`TvSeries`, `KNOWN_STATUSES` / `KnownStatus`, `NameValue`, `NameCount`), `filters.ts` (`Filters`, `SortKey`, `NumericSortKey`), `personal.ts` (`PersonalEntry`, `PersonalData`, `MineFilter`) — plus the compiler settings that decide how much the types can catch (`tsconfig.json`: `strict`, target/lib `ES2020`).

#### P2
- **Enriched series type** — `TvSeriesView = TvSeries & { progress: number; progressState: ProgressState; watchIndex: number; remainingMinutes: number | null }` computed once per data array next to `getTvIndex` (`progressOf` gives the state), so pages stop recomputing `episodesWatched / totalEpisodes` with their own edge-case handling.
- **Multi-select status** — `status: string` → `statuses: string[]` (repeated `?status=`), the one filter still single-valued; ship with settings versioning so saved filters / presets migrate.
- **`noUncheckedIndexedAccess`** — catches `chartColors[i]`, `buckets[idx].count++`, `entries[0][0]` (`topGenreByWatchTime`) and `warnings[0]` as possibly undefined. Expect a moderate number of fixes; most are real edge cases (empty arrays).
- **Type-level tests** — Vitest `expectTypeOf` for the guarantees the project relies on: `NumericSortKey` rejects a string field, `status` accepts any string but autocompletes known ones, `STATUSES` covers every `KnownStatus`, `SORT_LABELS` covers every `SortKey`. Today those guarantees are only "it compiled"; a refactor could silently weaken them.

#### P3
- **Runtime schema → inferred types** — one schema library (e.g. valibot, small) defining CSV row, settings and URL filters; types come from `InferOutput`. Removes hand-written validators in three places. Weigh bundle size vs the handful of hand checks.
- **Unified bucket type** — `{ range, count }`, `{ year, count }`, `{ decade, hours }`, `{ depth, count }`, `{ genre, pct }` alongside `NameValue` / `NameCount`: a generic `Bucket<K> = { key: K; value: number }` would let the chart registry idea render any distribution with one component. (Earlier review kept per-chart names deliberately — revisit only with the registry.)
- **`Theme` type in `src/types/`** — `themes.ts` holds both the type and the data; moving `Theme` (+ the `ThemeName` union) into `types/theme.ts` mirrors `series.ts` / `filters.ts` and lets `settings` validation import the type without the theme objects.
- **`exactOptionalPropertyTypes`** — distinguishes "missing" from "`undefined`" in props like `StatCard`'s `suffix` / `precision`; low value today, worth enabling alongside the settings schema.

### Outside `src/`
Scope: `series-search.py` (+ `scripts/test_series_search.py`, `scripts/run-python.mjs`), `public/tv_series.csv`, build/test config (`vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `tsconfig*.json`), CI (`.github/workflows/ci.yml`), repo hygiene (`package.json`, `openspec/`, docs).

#### P1
- **Re-watch moves the row to the end** — row order *is* the watch history, but `CsvStore.update()` rewrites an existing row in place. Adding season 4 of a show first saved a year ago leaves it buried, so Dashboard "Recently Watched" / Shows `recentFirst` never show it. On update, move the row to the end (default on, with a "keep position" checkbox for metadata-only fixes).
- **Bulk metadata refresh** — TMDB status / total episodes / rating / last air date go stale (a "Returning Series" ends, new episodes air, so "New eps" and completion % drift). A "Refresh all" action (and `--refresh` CLI flag) re-fetches details for every row through the existing worker + parallel pool (since 0.4.111 adding seasons already refreshes `REFRESHED_ON_UPDATE` for that one row), updates TMDB fields only (never `Seasons Watched` / `Episodes Watched` / runtime watched) and reports changes ("12 updated: 3 now Ended, 5 have new episodes"). Row order untouched.
- **Node 20 is EOL (April 2026)** — CI still runs `node-version: 20`. Move to Node 22 LTS (or 24), add `"engines"` + `.nvmrc`, and update the CLAUDE.md lock-file rule (it pins `npx -y npm@10 install` as "CI's npm").
- **Dedupe Vite** — top-level `vite@5` vs Vitest's nested `vite@8` (with its own optional-peer esbuild) caused the `npm ci` lock failures twice (0.4.x, 0.4.11). Upgrading the app to the Vite major Vitest uses (and `@vitejs/plugin-react` / `vite-plugin-pwa` to match) collapses the two trees and removes that whole class of lock-file breakage.
- **Type-check + lint `e2e/` in CI** — `e2e/` is outside `tsconfig.json` and `eslint src`; `Claude_History.md` (E2E section) documents a long ad-hoc `tsc` command instead. Add `tsconfig.e2e.json` (referenced from the root, `types: ["node"]`) so `tsc -b` covers it, and lint `e2e/` + `playwright.config.ts`.
- **Mark already-saved shows in the search table** — `series-search.py` already loads the CSV; show a ✓ / "saved (S1–S3)" column in the results `Treeview` so you don't open a show just to find it's already there.

#### P2
- **e2e list reads that wait** — `locator.evaluateAll` / `allTextContents` read the DOM once with no retry, so a read right after `goto` can see `[]` (the 0.4.77 My rating sort test). Make the `fixtures.ts` order helpers (`showCardOrder` / `showCardNames`) wait for a stable non-empty list (`expect.poll`) and use them everywhere; ditto `boundingBox()` reads (the flaky `skeletons` layout-shift check, BUG_BACKLOG).
- **e2e DOM-change recorder helper** — three specs install their own `MutationObserver` init script to record values over time (`data-source` progress texts, `skeletons` grid columns, `navigation` progress-bar show / hide). One `fixtures.ts` pair — `recordOnMutation(page, name, read)` + `recorded(page, name)` — next to `markNoReload` / `holdRoute`.
- **Flake visibility** — a full `npm run e2e` (~324 tests, ~12 min) usually has 1–3 one-off failures (network blip, skeleton remount) that pass alone. CI `retries: 1` with Playwright's "flaky" status in the report keeps them visible without failing the build; locally keep retries 0. Also seen: 0.4.131 targeted run — 4 `dashboard.spec.ts` CSV-banner tests failed once on a cold dev server and passed on rerun; the 0.4.111 run: `personal.spec.ts` "sort by My rating" takes ~23 s alone against a 30 s limit (`test.slow()`), and Show Detail's lazy chunk outlasting `cross-navigation`'s 15 s heading wait under load.
- **Headless CLI** — `python series-search.py add "Severance" --seasons 1-2`, `refresh`, `list --missing-posters`. Same `TmdbClient` / `CsvStore`, no Tk; scriptable, and testable in CI without a display (unlike `test:gen`).
- **Python checks in CI** — `ruff` + `mypy` (or `pyright`) on `series-search.py` / `scripts/` plus pure-function tests (`new_row`, `us_certification`, `first_runtime`, `redact`, `CsvStore` against a temp dir) that don't need Tk. `test:gen` stays local for the widget-driven part.
- **Declare Python deps** — the script imports `requests` but there's no `requirements.txt` / `pyproject.toml`; a minimal `pyproject.toml` (requests, dev: ruff/mypy) with a pinned Python version documents setup in one place.
- **"Last Watched" column** — the CSV has no timestamp, so the app can't do timelines, streaks or "watched this year". The generator stamps `Last Watched` (ISO date) on every add/update; the app treats it as optional (`null` for old rows) and falls back to row order. Unlocks a whole class of features (year in review, watch-time over time). CSV contract change → update `FIELDNAMES` and `CSV_COLUMNS` together (the contract test reads `FIELDNAMES` from the `.py` since v0.4.112, so a one-sided change fails CI).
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

