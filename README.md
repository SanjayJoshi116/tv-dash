# TV Dashboard

[![CI](https://github.com/SanjayJoshi116/tv-dash/actions/workflows/ci.yml/badge.svg)](https://github.com/SanjayJoshi116/tv-dash/actions/workflows/ci.yml)

**Live demo:** <https://sanjayjoshi116.github.io/tv-dash/> — a synthetic library of ~150 fictional shows (no one's real watch history); open your own `tv_series.csv` from the Data panel to try it with yours (it stays in your browser).

A personal TV watch-history dashboard built with React, TypeScript, and Ant Design. It turns a `tv_series.csv` file — built and enriched with [TMDB](https://www.themoviedb.org/documentation/api) metadata (posters, cast, ratings, keywords) — into a filterable show library and a 16-chart analytics view. Fully responsive, from a 320px phone screen up to a capped/centered 1600px desktop layout.

## Screenshots

Taken from the demo build (the public demo's synthetic library) with `npm run screenshots` (local only: builds to `dist-shots/`, serves it with `vite preview`, writes `docs/screenshots/*.png`).

| Dashboard | Shows |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Shows](docs/screenshots/shows.png) |

| Show Detail | Statistics |
|---|---|
| ![Show Detail](docs/screenshots/show-detail.png) | ![Statistics](docs/screenshots/statistics.png) |

| Mobile | Default Light theme |
|---|---|
| ![Mobile](docs/screenshots/mobile.png) | ![Default Light](docs/screenshots/theme-light.png) |

**Screenshot tip:** add `?theme=<name>` to any URL (e.g. `/stats?theme=Nord`, `?theme=default+light`) to open it in that theme for one visit without changing your saved choice — no flash on load, case doesn't matter.

## Highlights

- 16 Recharts charts grouped into 4 tabs (Overview / Watch Time / Ratings / People & Networks), all `useMemo`-ized
- 7 themes + System + Custom, zero hardcoded dark/light colors, chart colors, rating/completion tier colors, sidebar text and tooltips (per theme) checked for WCAG AA contrast, tier colors apart in lightness (readable without color vision) and never clashing with status / genre colors; theme choice syncs live across open tabs
- Fully responsive: icon-rail collapsible sidebar on desktop, fixed auto-hiding bottom nav bar on phone, 2–8 column poster grid, capped/centered content column
- Fast on big libraries: memoized filter pipeline, background parsing, prefetched pages (details under Performance)
- Installable PWA: works offline after one visit (cached CSV, offline notice), offers new versions with a Reload prompt
- Standalone TMDB-powered CSV generator (`tools/series-search.py`: a window or a command line) with incremental updates, Refresh All and history import

## Features

- **Dashboard** — 5-card stat row (icon badge + value-driven colors), a Milestones row (highest badge + progress to the next on five tracks: shows, hours, completed, episodes, genres explored), 3-card Highlights row (three of Most Watched / Top Rated / Newest Release / Longest / Most Episodes / Hidden Gem, rotating daily), Continue Watching (with an "Airing" tag on returning shows, a "New episodes" tag when the last episode aired after you last watched — the header counts them — time left per show, Most watched / Least time left order), Recently Watched, Top Genres/Watch Status/Ratings sidebar tabs (genre / status bars link to the filtered Shows list), Explore More CTA row, empty state for a fresh CSV, an Insights card (top genre's share of watch time, completion gap between genres, finished vs unstarted ratings, top decade — also on Statistics, scoped), and a "What should I watch?" picker (one not-started / in-progress show, weighted toward higher ratings; Continue / Start new, mood-genre chips and a time control (Any time / 30m / 1h / An evening) that favours shows that fit, Pick again never repeats). **Customize** hides / reorders any section (saved; Reset to default)
- **Analytics** — 12 stat tiles (info buttons on ambiguous metrics; Top Genre / Network, Completed, Not Started and Most-Watched Show link to the matching shows) and 16 charts across 4 tabs: genre distribution, status breakdown, language breakdown, age rating distribution, rating histogram, shows by year, top networks, top 10 by watch time, watch time by decade/year, rating vs popularity scatter, your rating vs TMDB and where you disagree most, completion by genre, seasons watched depth, top actors/creators. The chart group is in the URL (`/stats?tab=ratings` — reload / Back / shareable); click a bar, slice or point to open the matching Shows list (or the show itself). A scope row (genres with All / Any, status, progress, first-air years) narrows every tile and chart to a subset — "Statistics for 26 of 159 shows" — kept in the URL only (`/stats?genre=Crime`), and drill-down keeps it. Every chart card has **View as table** (exact values; on drillable charts each label is a link — keyboard-reachable drill-down) and **Expand** (a large dialog with the same tooltip / drill-down); empty charts say so instead of showing blank axes; tooltips follow the theme
- **Filter & search** — search by title, actor, keyword, genre, creator, or network (a typo that matches nothing — "breking bad" — lists close matches instead, under a "No exact matches" notice, and the search suggestions offer "Did you mean Breaking Bad?" — never when an actor or creator matches; click it, or reach it with ↓ / ↑ and press Enter, to open the show); filter by genre (match all or any), status (several at once) and watch progress (Not started / In progress / Completed — Dashboard's "View all" links open these); each genre / status / language / network option shows how many shows it would match with the other filters ("Drama · 42", dimmed at 0; no number at 0 while searching, since it may still find close matches); a "More filters" panel adds rating and first-air-year ranges, language and network; "Clear filters" on an empty result; sort by recently watched, rating, popularity, year, watch time, progress, episodes watched or name — ascending or descending (unknown values always last); a Grid / Table toggle (saved) switches to a dense sortable table — poster, name, year, rating, progress, watch time, status, genres — whose column headers set the same sort; filters persist across sessions (debounced) and live in the URL (`/shows?genre=Drama&sort=voteAverage` — shareable, bookmarkable, Back undoes a filter, Back from a show returns to the same page and scroll position); result-count row with removable filter chips and a one-click reset
- **Poster grid** — responsive card grid (2–8 columns) with TMDB poster images (fading in; a show without one gets its initials over a genre-tinted gradient), rating badges, color-coded genre tags (every TMDB TV genre), and pagination
- **Saved views & show all** — save the current Shows filters + sort as a named view (chips to re-apply / delete); page size **All** lists the whole library on one page (only nearby cards are rendered). On phones the filters live in a bottom drawer behind a "Filters (n)" button
- **Export** — Shows: **Export CSV** downloads every show matching the current filters and sort (all pages) with the same columns as `tv_series.csv`, so it opens in a spreadsheet and works as the data file again (formula-like cells are guarded with a leading `'`). Statistics: **Export JSON** downloads the scope, summary numbers and every chart's data. Files are named `tv-shows-YYYY-MM-DD.csv` / `tv-stats-YYYY-MM-DD.json`
- **Responsive layout** — icon-rail collapsible sidebar on desktop (collapse trigger at the bottom of the sidebar itself; labels as tooltips on hover / focus when collapsed); on phone, the sidebar is replaced entirely by a fixed bottom nav bar that auto-hides on scroll (tap the current page to scroll to the top; on a filtered list it goes back to the plain page); capped/centered content column
- **Show detail** — full page per show, its hero tinted with the poster's main color (contrast-safe): previous / next show in watch order with a "#n of N" badge, rating / watch-time / popularity rank in your library (+ a "Top 10%" highlight), "Open on TMDB", expandable overview, vote count, formatted air dates, cast, networks, creators, keywords, watch history with icon-annotated season tracker, time left (remaining episodes × runtime) and next unwatched season, "More like this" suggestions from your own library (shared genres / keywords / creators / networks — each says why, e.g. "Same creator · 2 shared genres", and marks shows not started yet), graceful fallback for missing/broken poster images, and a proper empty state for an invalid show ID; "Show more" appears only when the overview is actually truncated
- **7 themes + System + Custom** — Default Dark, Default Light, Dracula, High Contrast (extra-strong contrast for low vision / bright rooms), OLED Black (true black for OLED phones), Nord, Solarized Light, System (follows the OS light/dark setting live — High Contrast when the OS asks for more contrast; the default on first visit), or Custom: pick any accent color on a dark or light base and the chart palette is derived from it, every chart color kept readable (≥ 3:1) on the background; persists across sessions. Each theme also sets the card look (Dracula's shadows are purple-tinted, Nord's blue-grey). **Rating colors** (header → Customize) can be fixed (good ≥ 8, poor < 6) or relative to your library (top quarter of your rated shows good, bottom tenth poor). The theme selector previews every option (background + chart colors). Scrollbars and native controls match the theme, and the page paints in the right theme colors before the app loads (no flash)
- **Accessibility** — labeled form fields (`aria-label`/`id` on all filters), keyboard-operable cards and list items across the Dashboard (`role="button"`, Enter/Space handlers), the Shows grid as one Tab stop with arrow-key / Home / End navigation, every show card / row a real link (open in a new tab, copy link) with a descriptive name ("Breaking Bad, 2008, rated 8.9, 62 of 62 episodes watched"), hover tooltips on the collapsed sidebar; color is never the only signal — status tags and common genre tags carry an icon and a one-line explanation on hover / focus, and good / medium / poor rating colors differ in lightness, not just hue (red-green color blindness, grayscale); keyboard shortcuts (Ctrl/⌘ K quick switcher — jump to any show, actor, creator, page or Statistics chart group ("Statistics › Ratings", a real link) or run a command (Next theme, Refresh data, Open a file…, Keyboard shortcuts), with "Did you mean …?" on a typo, also from the header Search button; `g d` / `g s` / `g t` switch pages (shown next to each sidebar item), `/` jumps to Shows search, `t` next theme, `[` / `]` previous / next show in watch order on Show Detail, `?` lists them — off while typing in a field); page changes cross-fade — every page link, stat tile and `[` / `]` — and a show's poster moves into the Show Detail hero (the browser's View Transitions, where supported; same-page changes don't animate; Back / Forward replay it in reverse); respects the OS reduce-motion setting (page transitions off, no chart / UI animations, bottom nav hides without sliding)
- **Your take** — on any show: mark it a favorite, give your own rating (½–5 stars, shown as 1–10 next to TMDB's), mark it dropped, and keep notes — or from the keyboard: **f** favorite, **1–5** stars, **n** notes. Stored in this browser only (marks in localStorage, notes in IndexedDB), never in the CSV; favorites and dropped shows are marked on the Shows grid / table, **Mine** in More filters lists favorites / rated by me / dropped / not dropped, dropped shows leave Continue Watching, Not Started (and their View all lists) and the picker (and Show Detail tags them "Dropped", with "Dropped at N %" leading Watch History), favorites get their own Dashboard section and count double in the picker (with a Favorites only toggle), Shows sorts by **My rating**, Statistics compares your ratings with TMDB's (and lists where you disagree most — equal ratings left out), and the Shows export can include your notes. The Data panel exports / imports them (JSON, the newer edit of each show wins) — browser storage can be cleared, so keep an export: the app asks the browser to keep its storage on your first edit, the panel shows whether it does and when you last backed up, and a quiet notice offers "Export now" after 30 days with 10+ shows changed. `?reset` doesn't touch them.
- **Use your own CSV** — the header **Data** button opens a `.csv` from your disk (or drop one anywhere on the window; CSV text works too — paste it while the Data panel is open (cells copied from a spreadsheet work too), or drag it in from a spreadsheet, and it opens as "Pasted CSV"). Installed as an app (Chrome / Edge), the dashboard is also offered for **Open with** on `.csv` files: it starts with that file, followed for changes (a file it can't use is named with the reason, and the dashboard starts as usual). **Use the site's data** forgets the file at once and offers Undo for a few seconds, and the panel's **Recent** list reopens any of the last 5 files in one click. It's read in the browser only — nothing is uploaded — parsed with the same rules and warnings, and remembered for your next visit until you choose **Use the site's data**. In Chrome / Edge the file is followed: come back to the tab after editing it and the dashboard updates (after a reload, one click on **Reconnect** in the Data panel); where the browser can watch files (`FileSystemObserver`), a save shows up within a second without switching tabs — handy with the dashboard on a second screen. Files of 500 KB and more (about 125 KB on slower devices — 4 or fewer CPU cores or 4 GB of memory or less) are parsed in a background worker so the page stays responsive, with a "Reading <name>… N%" chip while they load; for a very big library the Shows list starts with the first rows ("Loading more…"; its count and Export wait for the rest) while the rest is parsed, and the Dashboard, Statistics and show pages wait for the full data (announced once to screen readers, kept clear of the phone bottom nav). Opening a second file before the first finished simply uses the newer one (the first one's background parse is stopped). With several tabs open, opening a file (or going back to the site's data) in one offers the same in the others — nothing switches unasked. When the site has no `tv_series.csv`, the error screen offers the same. For a bug report, the Data panel's **Copy diagnostics** copies the app version, browser, data source and the last loading steps with their timings — never show data, titles, TV IDs or file names (add `?debug=store` to the address to see those steps in the browser console). On the dev server, `?data=demo` shows a built-in demo library for that visit (`?data=demo-edge` adds a skipped record and one row per notice, for the warning banner).
- **Fresh data** — the header **Refresh data** button reloads the CSV in place (handy while `tools/series-search.py` adds rows) and says what changed ("2 shows added, 1 updated"; a followed file's update says the same), and coming back to the tab after 30 s or more does the same by itself; an unchanged file costs no download (304), and the other open tabs pick up the refreshed copy without downloading it again. When the dashboard opens from its saved copy and the server's file has changed since, a **New since your last visit** notice names the new and changed shows, and their cards are marked New / Updated for the visit. A background reload that would lose a large part of the library (30 % and at least 10 shows, or 10 more skipped rows — e.g. a half-written save) is held: the current data stays and the dashboard asks **Load it** / **Keep current** first, naming why (fewer shows, or more skipped rows); a file you open yourself is never held. With `npm run dev`, saving `public/tv_series.csv` updates the open dashboard within a second
- **Resilient routing** — per-route browser tab titles (show name on Show Detail, also in the header); Back from a show opened on Shows or Dashboard returns instantly to the page as it was left (kept mounted, hidden, behind Show Detail); one spelling per page URL (`/Stats/` becomes `/stats`, `/statistics` / `/stat` / `/show` lead to their page, query kept, no history entry); 404 page for unknown URLs ("Did you mean Statistics?" for a typo'd path, plus a Shows search; a readable show URL like `/shows/breaking-bad` suggests the closest show names); a page crash or failed page-code load shows an error inside the layout (navigation keeps working) and clears on the next navigation; moving to a page that isn't loaded yet keeps the current one on screen with a thin progress bar instead of a blank spinner; every navigation starts at the top of the page; trailing-slash URLs resolve to the right nav item

## Architecture & Data Flow

Single-page app, no backend. `tv_series.csv` is fetched at runtime, parsed once, and flows one-directionally into every page and chart:

```mermaid
flowchart LR
    CSV["tv_series.csv / saved copy / your own file"] --> Store["TV data store (sources, started before React renders) + CSV resource (load / retry / refresh) + parseSeriesCsv (PapaParse, worker for big files)"]
    Store --> Context["TvDataProvider: data context + meta context + the store (useShow selector)"]
    Personal["Your notes (localStorage)"] --> PersonalCtx["PersonalProvider"]
    Context --> Pages["Pages (Dashboard / Shows / Statistics / Detail)"]
    PersonalCtx --> Pages
    Pages --> Components["Components (props only)"]
    Components --> Charts["Recharts (ChartsSection)"]
```

The data lives in a small external store (`src/data/tvDataStore.ts`) that starts loading in `main.tsx`, before the first render; the site CSV's fetch lifecycle (timeout, automatic retries of network / 5xx errors, background refresh with validators) is a reusable CSV resource (`src/utils/csvResource.ts`). Pages select the data from the store via `useTvData()` (a typed `loading` / `error` / `ready` state, plus a shared per-data index) and personal notes via `usePersonal()`; the shell selects the meta (warnings, data age, refresh, data source) via `useTvMeta()` — two selectors over the one store (the data value shallow-compared, the meta value kept by the store as one object that changes only with its own fields), so each re-renders only when its own slice changes. The saved copy keeps the CSV text apart from a small confirmation record, so the routine "still the same" answer from the server doesn't rewrite the whole file; a local CSV goes to the background parser as the file itself. Components receive data as props and don't touch context directly. All aggregation (stats, chart data) lives in `src/utils/derive.ts` and is `useMemo`-ized against the raw CSV array.

## Getting Started

Requires Node 24 (`.nvmrc`; `nvm use` picks it up).

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server listens on localhost only. To check the mobile layout on an actual phone, run `npm run dev:lan` instead: it binds `0.0.0.0` and prints a Network URL reachable from other devices on the same network — which also serves your `public/tv_series.csv` to them, so use it on a network you trust. `npm run preview` is localhost-only too; `npm run preview:lan` serves a production build to the network (for checking the installable app on a phone).

## Production Build

```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build locally
```

To deploy, serve the contents of `dist/` from any static host (Vercel, Netlify, GitHub Pages, nginx, etc.).

**Supported browsers:** Chrome / Edge 110+, Firefox 115+, Safari 16+ (iOS 16+). The app uses ES2023 array methods (`toSorted`, `toReversed`) without polyfills, so older browsers show an error instead of the dashboard.

### Deploying under a sub-path

The default build expects to be served from a domain root (`https://example.com/`). To host it under a path — e.g. a GitHub Pages project site at `https://<user>.github.io/tv-dash/` — set Vite's base when building; nothing else changes:

```bash
npm run build -- --base=/tv-dash/   # any path, with leading and trailing slash
```

Routes, the CSV (`/tv-dash/tv_series.csv` — put `tv_series.csv` in `dist/` next to `index.html`), the PWA manifest and the service worker all follow the base.

**Deep links need an SPA fallback** — the server must answer unknown paths under the base (`/tv-dash/shows/12`) with `index.html`. Netlify / Vercel / nginx: a rewrite rule. **GitHub Pages** has none, but serves `404.html` for unknown paths, so ship a copy of `index.html` under that name:

```bash
npm run build:pages   # = build with --base=/tv-dash/ + copy dist/index.html → dist/404.html
npm run build:demo    # = build:pages + the synthetic demo library as dist/tv_series.csv
```

The live demo is deployed by `.github/workflows/pages.yml` after CI passes on `main`: `build:demo`, a check that the output holds no personal data (the library is byte-for-byte the demo set; no `backups/`, temp or `.bak` files), then GitHub Pages (one-time setting: Settings → Pages → Source: **GitHub Actions**). With Pages off, the run fails at `configure-pages` and nothing deploys; after turning it on, start the first deploy from Actions → Pages → **Run workflow** (or push to `main`). The demo set (`src/demo/demoCsv.ts`) includes one malformed row on purpose, so the warning banner shows.

(Edit the base in `package.json` if your repository isn't called `tv-dash`.) A relative base (`--base=./`) also works when the app is opened at its folder, but deep links need an absolute base. Opening the base without its trailing slash (`/tv-dash`) relies on the host redirecting to `/tv-dash/` — GitHub Pages does; `vite preview` doesn't.

### Install & offline (PWA)

The production build is an installable Progressive Web App (`vite-plugin-pwa`); the dev server has no service worker.

- **Install:** Chrome / Edge show an install icon in the address bar; on Android / iOS use "Add to Home Screen". It opens in its own window, with the title bar in the active theme's color.
- **Offline:** after one visit, the app opens and every page works without a network. `tv_series.csv` is fetched network-first (8s timeout) and falls back to the last copy, with an "Offline — showing saved data" notice while the browser is offline. Posters aren't cached — offline cards show the placeholder.
- **Updates:** when a new build is deployed, an open app shows **New version available — Reload** instead of swapping code under you (an installed window checks hourly and whenever it comes back into view). Reloading in one tab updates the others too — they say so and wait for their own Reload.
- **Privacy:** your CSV is kept in the browser — the last loaded copy in IndexedDB (so the next visit opens instantly, then checks for a newer file) and, in the installed app, the service worker's Cache Storage (same device / profile as the saved settings). `?reset` deletes the IndexedDB copy; clear site data to remove the service worker's copy too.

## Data

Place your `tv_series.csv` in the `public/` directory. The app fetches it at runtime — swap it out without rebuilding. The file is not included in this repo; see the column schema below to create your own.

> **Note:** The last rows in the CSV are treated as most recently watched (no timestamp field).

Required columns: `TV ID`, `Name`, `Vote Average`, `Genres`, `Status` — a file missing any of them fails to load. A row with the wrong number of fields or a blank/invalid/duplicate `TV ID` is skipped rather than failing the whole file — a warning banner above every page lists skipped rows (full list in the console). Kept rows whose values contradict each other (episodes watched over the total, a watched season or the season in progress beyond the season count, a negative count, an unreadable First Air Date, Last Watched or Partial Season, a disallowed poster URL) are listed in the same banner as notices and shown unchanged; a notice-only banner is informational. Column headers match regardless of extra spaces and letter case, and a few short names work too (`Actors` / `Cast`, `Keywords` / `Tags`, `Runtime Watched`); when a file has both a short name and the standard one, the standard column is used wherever it is, and of two columns with the same name the first is used; empty lines before the header are ignored, whatever their line endings. A broken quote fails the load (it would otherwise swallow every following row), and so does every row being skipped. Empty lines before the header row are ignored. An empty file shows the Dashboard empty state. CSV values are only ever rendered as text or image sources (never raw HTML or links).

### Expected columns

| Column | Type | Notes |
|--------|------|-------|
| TV ID | number | Unique positive integer; rows without one, or repeating an earlier ID, are skipped |
| Name | string | |
| Language | string | ISO code, e.g. `ja`; blank or `N/A` = unknown |
| Seasons | number | Blank or `0` = unknown (shown as `–`) |
| Episode Runtime | number \| `N/A` | Minutes |
| First Air Year | number | Blank or `0` = unknown (shown as `–`, sorted last) |
| Genres | string | Comma-separated |
| Creators | string | Comma-separated |
| Networks | string | Comma-separated |
| Status | string | TMDB status: `Returning Series`, `Ended`, `Canceled`, `In Production`, `Planned`, `Pilot` |
| Total Episodes | number | |
| Last Episode Air Date | date | `YYYY-MM-DD` |
| Popularity | number | |
| Vote Count | number | |
| Vote Average | number | 0–10 scale; blank or `0` = unrated (hidden, sorted last) |
| Actors/Actresses | string | Comma-separated |
| Keywords/Tags | string | Comma-separated |
| First Air Date | date | `YYYY-MM-DD` |
| Overview | string | |
| Tagline | string | |
| Poster URL | string | Full `https://image.tmdb.org/…` poster URL — any other address is never loaded (placeholder + a data warning) |
| Age Rating | string | e.g. `TV-14`, `TV-MA`; blank or `N/A` = unknown |
| Seasons Watched | string | Comma-separated season numbers (duplicates and non-positive values ignored) |
| Episodes Watched | number | |
| Total Runtime Watched (min) | number | |
| Last Watched | date | `YYYY-MM-DD`, optional (since 0.4.182): the day the generator last added watched seasons; files and rows without it load as before. Shown on Show Detail; "recent" order is still the row order |
| Partial Season | string | Optional (since 0.4.183): the one season in progress, `S3:5/8` (5 of its 8 episodes watched) or `S3:5` when the count is unknown; its episodes are already in Episodes Watched / Total Runtime Watched. Anything else, or a season beyond `Seasons`, = none (a data notice) |

## Generating the CSV

`tools/series-search.py` is a Tkinter desktop app (plus a command line, below) that builds and maintains `tv_series.csv` by querying the [TMDB API](https://www.themoviedb.org/documentation/api). It updates incrementally (see Notes below). Network calls run in background threads, so the window stays responsive, and the TMDB credential is stripped from any error message. Writes are safe: the current file is first copied to `public/backups/` (the newest 10 are kept; gitignored and never part of the built site, like a temp file left by an interrupted save — **Undo Last Save** restores the file from before the last save, and pressing it again brings back what was replaced; other files dropped into `backups/` are ignored), a rewrite goes through a temp file (never a half-written CSV), a file re-saved by Excel (UTF-8 BOM) still works, and any save error is shown in a dialog.

**Requirements:** Python 3.13 (`.python-version`, with Tk) and `requests` — declared in `requirements.txt`:

```bash
pip install -r requirements.txt
pip install Pillow                    # optional: poster thumbnails in the search preview
pip install -r requirements-dev.txt   # optional: + pinned ruff, mypy, pytest
```

Set a TMDB credential as an env var (free at [themoviedb.org](https://www.themoviedb.org/documentation/api) → Settings → API; see `.env.example`) — preferably the **v4 read access token**, which is sent in the `Authorization` header and never appears in a URL; the v3 API key still works (it travels as the `api_key` query parameter). When both are set, the token is used. Neither is ever printed, logged or shown in an error message.

```bash
export TMDB_READ_TOKEN=your_v4_read_access_token   # Windows: set TMDB_READ_TOKEN=...
# or: export TMDB_API_KEY=your_v3_api_key
```

**Run:**

```bash
python tools/series-search.py
```

**Command line** (no window — same rows as the window writes; `--help` for all options):

```bash
python tools/series-search.py add "Severance" --seasons 1-2   # search, add / update the show
python tools/series-search.py add --id 95396 --seasons 3      # by TMDB ID (no search); --keep-position: don't move the row
python tools/series-search.py add "The Office" --pick 2       # the title matched several: use the 2nd listed
python tools/series-search.py list --missing-posters          # name, TMDB ID, seasons watched (also --returning)
python tools/series-search.py refresh                         # = Refresh All: re-fetch every show's TMDB details
python tools/series-search.py undo                            # = Undo Last Save (run again to redo)
python tools/series-search.py import NetflixViewingHistory.csv --from netflix   # also trakt (history JSON), tvtime (CSV)
```

A title matching several shows writes nothing: the candidates (name, year, TMDB ID) are printed and the exit status is 2 — rerun with `--pick N` or `--id`. `--seasons` takes `1-3,5`; without it a new show is saved with nothing watched yet. Exit status 1 when anything failed (a season that couldn't be fetched is skipped, as in the window). `list` needs no TMDB credential.

**Import** (window: **Import History…**, or `import` above) reads another tracker's viewing history — a Netflix `NetflixViewingHistory.csv` (Account → a profile → Viewing activity → Download all; the full data download's `ViewingActivity.csv` holds every profile and is refused), a Trakt history JSON, or a TV Time CSV (show name, season, episode and date columns; its exact export format is assumed) — groups the episodes per show and matches each on TMDB. Titles that aren't certain (several results, no exact name) are listed for review: pick a candidate or skip. Nothing is written before you confirm (`--dry-run` only lists; `--yes` writes the certain matches and skips the rest). Shows are written oldest watched first, so the newest ends last; a show already saved gets the seasons merged (when you watched it later than the imported history, its Last Watched date and place stay); the latest, partly watched season becomes the season in progress. The whole import is one backup — **Undo Last Save** takes it all back.

**How it works:**

1. Search a TV series by name — results pulled from TMDB
2. Select a show from the results table — the preview beside it shows its poster (with Pillow installed) and overview; the **Saved** column marks shows already in the CSV with the seasons you've watched (`✓ S1–S3, S5`)
3. Pick which seasons you watched in the season panel — and, for a season you're partway through, pick it under **In progress** with the episodes watched (saved as `Partial Season`, counted exactly in episodes and runtime watched; ticking that season as watched later clears it)
4. Click **Save to CSV** — appends a new row (or updates an existing one) in `public/tv_series.csv`
5. Now and then click **Refresh All** — re-fetches every saved show's TMDB details (status, total episodes, rating, last air date…) so "New eps" and completion stay current. Only TMDB columns change, never what you watched or the row order; the CSV is written once at the end (Cancel writes nothing; nothing at all when only popularity / vote counts moved) and a summary lists what changed and which shows failed

The whole flow works from the keyboard: **Enter** searches, **↓** moves into the results (**↑ / ↓** pick), **Enter** opens the season panel, **Space** ticks the focused season (**Tab** moves), **Enter** saves, **Escape** closes the panel. The window is dark or light following the OS setting, in the dashboard's Default Dark / Default Light colors (`TVDASH_GEN_THEME=dark` or `light` overrides it).

**Notes:**
- Re-adding a show with new seasons updates the existing row rather than duplicating it, and moves it to the end of the file (it was just watched, so it shows under Recently Watched). Tick **Keep position** in the season panel (`--keep-position` on the command line) to update it where it is, e.g. for a metadata-only fix.
- Row order is watch order (see the note under Data). Each save that adds seasons or changes the season in progress also stamps `Last Watched` with the day's date (a show added with nothing watched gets none) (a CSV from before that column gets it on the next save, empty for older rows).
- Writes straight to `public/tv_series.csv` next to the script, whatever folder you run it from — no copy step.
- Unknown values are written as blank (older rows may contain `N/A`; the dashboard treats both as unknown).

## Stack

- [React 19](https://react.dev) + [TypeScript 5.4](https://www.typescriptlang.org)
- [Ant Design 5.25+](https://ant.design) — UI components and theming
- [Recharts 3](https://recharts.org) — charts
- [PapaParse 5.4](https://www.papaparse.com) — CSV parsing
- [React Router 7.18](https://reactrouter.com) — routing (data router: route `lazy`, error elements, `useNavigation`)
- [Vite 8](https://vitejs.dev) — build tool (the same Vite Vitest uses)
- [vite-plugin-pwa 2](https://vite-pwa-org.netlify.app) (Workbox) — manifest + service worker

## Testing

[Vitest](https://vitest.dev) + [Testing Library](https://testing-library.com). Tests run in a node environment by default; DOM tests opt into jsdom with a `// @vitest-environment jsdom` first line (see `useBreakpoints.test.ts`). 104 suites, about 1,640 tests:

- `src/data/tvDataStore.test.ts` — the data store driven directly (`createTvDataStore()`, `start()` / `dispose()`, no React): status + error kinds (incl. a web page instead of the CSV), automatic retries, superseded response, timeout, background `refresh()` (keeps data on failure, one fetch for concurrent calls, 304 / validators), instant start from the saved copy, local files, load timing, big-file progress, source epochs (a choice supersedes older loads), meta-only confirmations of the saved copy, a remembered Blob, the lifecycle (no boot after `dispose()`), the meta object's identity; waits for the store's background work use the test-only `whenIdle()` (on `TestableTvDataStore`, what `createTvDataStore()` returns), and a later `loadedAt` is set with `vi.setSystemTime`, never a sleep; what each reload changed (`lastChange` / `sinceVisit`); `tvDataStore.model.test.ts` — model-based race test (fast-check scheduler over every async step, invariants after each change); `tvDataStore.localQueue.test.ts` — remembered-file write order; `tvDataStore.demo.test.ts` — the dev demo source. Fakes: `csvFetch.fixture.ts` (`fakeResponse`, `deferred`, `stubFetch`), `parseWorker.fixture.ts` (`bigCsv`, `fakeParseWorker`), `tvDataStore.fixture.ts` (store helpers + the model test's scheduled world)
- `src/utils/csvResource.test.ts` / `src/utils/csvFetch.test.ts` / `src/utils/retry.test.ts` — the generic CSV fetch lifecycle, request layer, retry / timeout helpers
- `src/utils/reuseRows.test.ts` / `src/hooks/useStoreSelector.test.ts` / `src/utils/shallowEqual.test.ts` / `src/context/TvDataProvider.test.tsx` — unchanged rows keep their objects, selector re-renders only on its slice (a progress step re-renders neither data nor meta consumers)
- `src/utils/debounce.test.ts` / `src/hooks/useDebouncedSave.test.ts` — delayed saves flushed on unmount and `pagehide`
- `src/hooks/useBreakpoints.test.ts` / `useScrollDirection` / `useClampOverflow` / `useSidebarCollapsed` tests — first-render breakpoints from one shared store, cached by query and reset by `stubMatchMedia` (+ `heroLayout.test.ts`, the Show Detail hero), bottom-nav auto-hide, "Show more" check, sidebar state
- `src/utils/loadTiming.test.ts` / `src/hooks/useFirstChartMark.test.ts` / `src/components/RefreshDataButton.test.tsx` / `src/utils/dataSourceEvents.test.ts` — performance measures, dev-only timing text, open-result toasts
- `src/utils/csvCache.test.ts` / `src/utils/parseCsvAsync.test.ts` / `src/utils/dataError.test.ts` / `src/utils/tvIndex.test.ts` (incl. per-show views: progress clamp / null, state, watch position, time left) — saved CSV copy (text + confirmation record, v2 → v3 upgrade, one-transaction boot read) + local source store (Blob or text; `rememberLocalFile`'s fallbacks — file + handle → file → text + handle → text; IndexedDB, faked), worker parsing (string or Blob input, the per-device size threshold), error copy, shared index
- `src/utils/personal.test.ts` / `src/context/PersonalProvider.test.tsx` — personal notes: validation, merge, export / import, debounced saves, cross-tab; the backup record (status, reminder, an imported file as the last backup)
- `src/components/PersonalDataActions.test.tsx` / `src/utils/storagePersistence.test.ts` — the Data panel's backup and persistence lines; asking the browser to keep the storage
- `src/pages/dashboard/highlightCandidates.test.ts` — the six Highlights candidates and the three chosen per day (a repeated show before a card without one)
- `src/pages/<Page>.test.tsx` — one test file per page (Dashboard, Shows, Show Detail, Statistics, not found) on the `renderWithTvData` helper
- `src/utils/parseSeriesCsv.test.ts` — CSV parsing rules (row mapping, skipped rows, fatal errors, numeric fallbacks; one step-mode driver, the former parity cases' outputs pinned); shared CSV fixtures in `parseSeriesCsv.fixture.ts`
- `src/utils/derive.test.ts` — every aggregation function in `derive.ts`; `src/utils/summary.test.ts` — the one-pass library summary returns exactly what the per-function passes did (edge cases + a generated 2k-row library)
- `src/utils/color.test.ts` / `src/customTheme.test.ts` — color math + WCAG contrast + CIE76 ΔE, `paletteAt` wrapping, `mixColors`, and the Custom palette staying readable and distinct for 1560 accent / base combinations
- `src/ThemeContext.test.tsx` — Custom accent saving (debounced, flushed on unmount) and cross-tab sync that never reverts an unsaved change
- `src/constants/paths.test.ts` — resolving Vite's base (absolute / relative) for the router and CSV URL
- `src/themeBootScript.test.ts` — runs the generated no-flash script against URL overrides, saved / corrupt settings and `?reset`
- `src/constants/colors.test.ts` — color helpers (per-theme rating / completion tiers), status labels / descriptions / badge contrast, status ordering, and the **palette collision** rules (status, genre, tier and star colors ΔE ≥ 15 apart in every theme); poster placeholder initials ≥ 3:1 on both gradient stops for every theme × chart color
- `src/components/StatusTag.test.tsx` / `src/pages/dashboard/sections.test.ts` — status tag icon / tooltip / unknown statuses; Dashboard list caps
- `src/components/ShowCard.test.tsx` / `src/pages/dashboard/ContinueWatching.test.tsx` / `NotStartedList.test.tsx` / `WatchPicker.test.tsx` — the card's rating badge stays in the top-right corner; View all opens Shows with Not dropped; the picker's short time labels on a phone (`stubMatchMedia(false, { width })`)
- `src/types/types.test.ts` — type-level guarantees (read-only data, `TvId` / `IsoDate` brands, typed routes, `Bucket`, exhaustive status / sort / theme tables, exact optional personal fields); they fail `npm run build` (`tsc -b`), not Vitest
- `src/themes.test.ts` — theme preference parsing (incl. Custom settings fallbacks), System → Default Dark / Light resolution, `THEME_NAMES` = the built-in themes in picker order, and a **theme contract** (every theme — built-ins and sample Custom themes — complete, 10 distinct chart colors, WCAG AA contrast for chart text and colors, tier fills, badge text on fills, tier fills ≥ 1.4:1 apart in luminance, sidebar menu text ≥ 4.5:1 idle and hovered, text on the primary fill (buttons, badge counts, selected sidebar item) and antd Tooltip text ≥ 4.5:1, the card look, and the rating star)
- `src/hooks/useMediaQuery.test.ts` / `src/hooks/useOnlineStatus.test.ts` — live `matchMedia` and online/offline hooks (jsdom)
- `src/hooks/useHotkeys.test.ts` — keyboard shortcut hook: sequences + timeout, suppression while typing / with modifiers (jsdom)
- `src/routes/pageTitle.test.ts` / `src/utils/pageTitle.test.ts` / `src/hooks/useDocumentTitle.test.ts` — header + browser tab title per route (from the page table), `normalizePath`
- `src/App.test.tsx` — root smoke test: the real app mounts every route, handles corrupt saved settings and switches theme (the slowest suite, ~20–40s: it loads antd + Recharts in jsdom)
- `src/routes/pageLoaders.test.ts` — idle-prefetch connection policy, prefetch dedupe / retry
- `src/utils/showFilters.test.ts` — Shows search (incl. the close-match fallback) / genre / status / rating / year / language / network filters, sorts, saved-filter validation, URL params codec, filter option counts (each count equals the list that option gives)
- `src/utils/showsLink.test.ts` — cross-navigation targets stay on `/shows`; hostile values (`&`, `#`, `javascript:`) round-trip as literal text
- `src/routes/search.test.ts` — per-page URL codecs (defaults omitted, canonical order, round trip), `pageLink`
- `src/utils/viewTransitions.test.ts` — a skipped page transition's rejected `ready` is handled
- `src/utils/posterMorph.test.ts` — the poster transition name on the clicked card only (the hero gives it up); `useGo` asks for a View Transition only on a page change, never under reduced motion (`src/routes/useGo.test.tsx`)
- `src/routes/KeptPage.test.ts` / `src/routes/KeptPage.render.test.tsx` — when a list is kept / dropped; the kept Shows hidden behind Show Detail and shown again on Back (same tree, filters kept)
- `src/routes/CanonicalPath.test.tsx` / `src/hooks/useScrollRestoration.test.tsx` — aliases and spelling fixes (replace, query / hash kept, Back skips the alias, unknown paths untouched); a spelling-only replace keeps the scroll
- `src/routes/pages.test.ts` / `src/routes/matchPage.test.ts` — page table invariants (unique keys / paths, nav order, parents are nav pages); pathname → row matching, the selected nav item
- `src/constants/shortcuts.test.ts` / `src/components/ShortcutsHelp.test.tsx` / `src/components/SidebarMenu.test.tsx` — no two shortcuts share a key, go-to keys from the page table; cheat-sheet order and page groups; sidebar key hints
- `src/routes/paths.test.ts` / `src/routes/useGo.test.tsx` — typed routes: `showPath`, `useGo` (typed target, query target, Back)
- `src/utils/tvId.test.ts` — `parseTvId`: canonical positive integers only (`012`, `1e3`, ` 12`, `%31`, > 2^53 rejected)
- `src/utils/settings.test.ts` / `src/components/RootErrorBoundary.test.tsx` — settings reset, `?reset`, cross-tab settings subscription, settings migrations (v2: single status → statuses in saved filters / views), crash recovery screen
- `src/components/DataGate.test.tsx` — the shared loading → error → data gate every data page renders through
- `src/utils/serviceWorker.test.ts` — activating a waiting service worker before the crash screen's Reload
- `src/hooks/usePrefersReducedMotion.test.ts` / `src/hooks/useShortcutsSuspended.test.ts` — live reduce-motion preference; shortcut suspension while a dialog is open
- `src/components/charts/chartTable.test.tsx` — the chart table (16 unique ids in page order, every tab used, empty states, each chart's table rows / drill targets match its chart)
- `src/utils/statsNav.test.ts` — chart drill-down URLs (shows / lists, scope kept)
- `src/utils/posterUrl.test.ts` / `src/utils/suggestions.test.ts` / `src/utils/platform.test.ts` — TMDB poster renditions + `srcset`; quick-switcher / search suggestions (accents, ranking, recent shows, "Did you mean" — also rendered in `src/components/QuickSwitcher.test.tsx` and `FilterBar.test.tsx`); `Ctrl` vs `⌘` shortcut labels
- `src/utils/chunkReload.test.ts` / `src/utils/hash.test.ts` / `src/utils/format.test.ts` / `src/utils/filterPresets.test.ts` — stale-chunk detection + one-reload guard; warning-set fingerprint; display formatters (pinned en-US numbers and strict UTC dates, durations, compact axis values, "Loaded … ago"; `Intl` formatters created on first use); saved Shows views (validation, limit, replace by name)
- `src/hooks/useCountUp.test.ts` — stat count-up (lands exactly, off under reduced motion, no replay)
- Component tests (jsdom): `CsvWarningBanner` (Show all, Copy, remembered dismissal, rows vs notices, notice values not hashed), `PageError` (one automatic reload, Go to Dashboard), `LoadingState` (200ms delay), `StatCard` (hover text, info, links, tint), `FilterBar` (chip removal, live count, phone layout), `NavProgress` (delay, hidden when done)
- `src/utils/insights.test.ts` / `src/utils/picker.test.ts` / `src/utils/milestones.test.ts` — Dashboard insights, "What should I watch?" pool + weighting (incl. the time budget), milestone thresholds
- `src/utils/progress.test.ts` / `src/pages/dashboard/ContinueWatching.test.tsx` / `src/pages/dashboard/WatchPicker.test.tsx` — "new episodes" (last episode after last watched), the Continue Watching tag + header count; the picker's time control
- `src/components/PosterThumb.test.tsx` — the initials placeholder (null / broken URL, one letter when small), poster fade-in (none under reduced motion, a cached image never hidden)
- `src/utils/dashboardLayout.test.ts` — saved Dashboard layout repair, move / hide sections
- `src/utils/fuzzy.test.ts` — not-found suggestions: name matching, path typos, malformed URL encoding; the Shows search's close-match score
- `src/utils/parseSeriesCsv.property.test.ts` — property-based parser tests (`fast-check`, fixed seed; `FC_SEED` / `FC_RUNS` to explore): any cell text parses, unknowns stay empty, lists / seasons stay clean, text round-trips, bad IDs skipped
- `src/utils/a11y.test.ts` — Enter / Space activation like a native button (held Enter fires once, Space on release)
- `src/utils/gridNav.test.ts` — Shows grid arrow / Home / End navigation
- `src/utils/posterColor.test.ts` / `src/hooks/usePosterColor.test.ts` — poster dominant color and a tint that keeps hero text and links ≥ 4.5:1 in every theme
- `src/utils/exportData.test.ts` / `src/utils/exportData.property.test.ts` / `src/utils/download.test.ts` — CSV / JSON export (formula guard, the one lossy `'=` case) and the Blob download; a property test (`fast-check`, generators in `exportData.fixture.ts`) checks that any generated library — with or without personal columns — survives export → parse unchanged, with no warnings; the Statistics JSON keeps its field names for every chart

```bash
npm run test        # run once
npm run test:watch  # watch mode
npm run test:coverage # once, with v8 coverage (HTML in coverage/; CI runs this)
npm run bench       # parser / Dashboard / Statistics timings on 1k–50k-row libraries (local only, not in CI)
```

**Browser e2e** — [Playwright](https://playwright.dev) suite in `e2e/` (dashboard, show detail, shows page, mobile bottom nav, theme / System / first paint, page titles, crash recovery / `?reset`, reduced motion, rating badge contrast, cross-tab settings sync, route prefetch, navigation progress bar / in-layout page errors / stale-chunk reload, keyboard shortcuts, quick switcher, Custom accent theme, time left, More like this, watch order, library ranks / TMDB link, chart table / expand views, stat tiles, saved views / show all, header refresh / sidebar, saved data copy / stale notice, opening and following your own CSV, personal favorites / ratings / notes) plus a separate `pwa` suite (`npm run e2e:pwa`) that builds the app and runs against `vite preview` with service workers on (manifest, offline reload of every page from the cache, offline notice, `theme-color`). It serves its own synthetic CSV (skipped rows, blank / `N/A` / fractional / huge values, broken posters) via route interception, so it never depends on your data; a separate smoke test checks the real `public/tv_series.csv` when present. Specs read lists and boxes through retrying helpers in `e2e/fixtures.ts` (`stableList` / `stableBox`; a lint rule flags one-shot reads; `shownTexts` reads a row's text without the poster placeholder's hidden initials), and long tests are marked `test.slow()` with their measured time. Before the first test, `e2e/global-setup.ts` opens every page once so the dev server has compiled them (main suite only), and the console-error guard ignores only `net::ERR_NETWORK_CHANGED` (a host network change).

```bash
npx playwright install chromium   # once per machine
npm run e2e                       # starts the dev server on :5199 automatically
npm run e2e:pwa                   # PWA suite: builds, then runs against vite preview on :4199
npm run e2e:subpath               # sub-path suite: builds with --base=/sub/, then vite preview on :5299
npm run e2e:visual                # visual regression over the demo build (local, opt-in; :5399)
```

**CSV generator** — `tools/test_series_search.py` imports the generator window (`tools/tvdash_gen/gui.py`) and drives its real Tk window with TMDB faked and a temp CSV (your CSV and API key are never used) — including checks that the window stays responsive while a request is slow. Needs a display, so it's local-only. `npm run test:gen` finds `python` / `py` / `python3` itself (`scripts/run-python.mjs`). The core (`new_row`, `us_certification`, `first_runtime`, `redact`, `saved_seasons`, `parse_seasons`, `save_seasons`, `CsvStore`) and the command line (`add`, `list`, with a fake TMDB session) are also tested without Tk in `tools/tests/` (pytest), and CI's `python` job runs those with ruff and mypy.

```bash
npm run test:gen
ruff check && ruff format --check && mypy && pytest
```

## Performance

- Search filter persistence is debounced (300ms) rather than writing to `localStorage` on every keystroke (and still saved when the tab closes within the delay)
- The data request starts before React renders (`main.tsx` starts the data store); a refreshed CSV keeps the objects of unchanged rows, so per-show views skip re-rendering
- Load timing is recorded as `tvdash:*` performance measures (fetch, parse, first data shown, first chart) — see DevTools' Performance panel; the dev server's Refresh tooltip shows the last load's durations
- Route chunks are idle-prefetched after initial mount, except under Data Saver or a 2G connection; hovering/focusing a nav item or a show card loads that page's chunk first (`src/routes/pageLoaders.ts`)
- All Recharts `ResponsiveContainer`s use `debounce={TIMING.chartResizeDebounce}` (200 ms) — avoids re-rendering on every animation frame during sidebar collapse
- `React.memo` on `ShowCard`, `ShowGrid`, `StatsBar`, `ChartsSection`; `useDeferredValue` on search input
- List thumbnails use `loading="lazy"` (the Show Detail hero image is intentionally excluded — it's above the fold)

## Troubleshooting

- **Blank page or a "TV Dashboard couldn’t start" screen** — click **Reset saved settings** on that screen (clears the saved theme, Shows filters and sidebar state, then reloads). If even that screen doesn't appear, open any URL with `?reset` (e.g. `http://localhost:5173/?reset`): saved settings are cleared before the app starts (the page already paints in the default theme) and only that parameter is removed from the address bar.
- **Stuck on an old version or old data in the installed / offline app** — accept the **Reload** prompt if one is showing; otherwise clear site data (DevTools → Application → Storage → *Clear site data*, or the browser's site settings). That removes the service worker and every cached copy of the CSV; `?reset` deletes only the IndexedDB copy. A "Showing saved data — it may be out of date" notice means the newer file couldn't be loaded; **Retry** tries again.
- **"Data file not found" although the site is up** — there's no `tv_series.csv` next to `index.html`. Hosts that rewrite missing files to the app page (Netlify / Vercel / GitHub Pages rules, and Vite's own dev / preview servers) are detected and reported this way too, with **Open a CSV file…**. Brief network errors or 5xx answers are retried automatically (after ~1s and ~3s) before any error shows.
- **A page shows "Something went wrong loading this page"** — that page crashed, or its code failed to load twice in a row (after a deploy the app first reloads itself once — not while offline, where a reload would only reach the browser's offline page); **Retry** reloads it, **Go to Dashboard** leaves it, **Copy details** copies the error for a bug report, and the rest of the app keeps working.
- **"N rows in tv_series.csv skipped"** — those rows have a wrong field count or an invalid / duplicate TV ID; **Show all** lists them, **Copy** copies the list. When more than 50 rows share one problem, the list shows the first 50 and a "+ N more …" line (skipped rows are always listed in full). Dismissing it hides it until the set of skipped rows changes (`?reset` shows it again).
- **"You're offline"** instead of the data — the CSV couldn't be loaded without a connection; it loads by itself when you're back online.

## CI

[GitHub Actions](.github/workflows/ci.yml) runs on every push/PR to `main`: Node 24 (from `.nvmrc`): `npm run lint` (ESLint on `src`, `e2e/` and the Playwright configs, then a type-check of `e2e/`; also keeps the test-only helpers `createTvDataStore`, `resetBreakpointStores` and `writeLocalSource` out of app code), `npm run format:check` (Prettier on `src` + `e2e`), `npm run test:coverage` (unit tests with v8 coverage, HTML report uploaded), `npm run build` (type-check + production bundle), a bundle budget (`scripts/bundle-budget.mjs`: each chunk's gzip size against `bundle-budget.json`), a `python` job (`ruff check`, `ruff format --check`, `mypy`, `pytest` for the generator, `tools/series-search.py` + `tools/tvdash_gen/`), and a separate `e2e` job (`npm run e2e` on Chromium with one retry, then `npm run e2e:pwa` on a production build + `vite preview`, then `npm run e2e:subpath` on a `--base=/sub/` build). Tests that passed only on the retry are listed in the job summary, per suite (`scripts/flaky-summary.mjs`), and each suite's HTML report is uploaded on every run.

## Project Structure

```
src/
├── themes.ts                 # 7 typed theme definitions (ThemeName) + Theme type, System preference resolver (dependency-free: vite.config.ts imports it)
├── customTheme.ts            # Custom theme: buildCustomTheme(accent, base) + readable derived chart palette
├── themeBootScript.ts        # Generates the inline no-flash theme script (URL override → saved → System)
├── antdTheme.ts              # antd ConfigProvider theme: algorithm, readable primary-button text, motion
├── ThemeContext.tsx           # AppThemeProvider (theme state, persistence, antd ConfigProvider) + useTheme() / useThemeSetting()
├── constants/
│   ├── csvFile.ts            # CSV_FILE (env-free, shared with e2e)
│   ├── paths.ts              # BASE_PATH (router basename), CSV_URL — from Vite's base (sub-path / relative)
│   ├── colors.ts             # Genre / status color tables + tier color helpers (tier colors read the theme)
│   ├── labels.ts             # Option labels (sort, progress, mine, genre mode) + stat tile info texts
│   ├── layout.ts             # Spacing, grid columns, chart height, card style, visually-hidden style
│   ├── commands.ts           # COMMANDS: the app commands (label, keywords, shortcut) the quick switcher runs — actions in useAppCommands
│   └── shortcuts.ts          # SHORTCUTS (global) + NAV_SHORTCUTS (from the page table) + PAGE_SHORTCUTS (per page): keyboard shortcut lists (handlers + cheat sheet)
├── context/
│   ├── TvDataProvider.tsx    # Reads the data store into the data + meta contexts (+ the store); refresh on tab return, dev CSV reload
│   ├── useTvDataContext.ts   # Contexts + useTvData() / useTvMeta() / useShow() (store selector)
│   ├── tvData.fixture.tsx    # Test helper: renderWithTvData / makeTvDataValue
│   ├── PersonalProvider.tsx  # Personal notes state (debounced saves, cross-tab)
│   └── usePersonal.ts        # Personal context + usePersonal()
├── hooks/
│   ├── useDocumentTitle.ts   # Sets the browser tab title
│   ├── usePosterColor.ts     # Dominant color of a poster (CORS-safe, cached) for the Show Detail tint
│   ├── useShortcutsSuspended.ts # Shortcuts off while a dialog owns the keyboard
│   ├── useHotkeys.ts         # Global keys + `g x` sequences, off while typing / with Ctrl·⌘·Alt
│   ├── useCountUp.ts         # Stat tile count-up (once, reduced-motion aware)
│   ├── useGridWindow.ts      # Windowed rows for the Shows "All" grid (scrolls #app-content)
│   ├── useMediaQuery.ts      # Live matchMedia (prefers-color-scheme)
│   ├── useOnlineStatus.ts    # Live navigator.onLine (offline notice)
│   ├── usePrefersReducedMotion.ts # OS reduce-motion preference
│   ├── useRefreshOnVisible.ts   # Background refresh when the tab becomes visible again (≥ 30 s)
│   ├── useScrollRestoration.ts  # Content scroll per history entry (restored on Back / Forward)
│   ├── useBreakpoints.ts     # antd breakpoints correct on the first render (one shared store) + useResponsiveColumns
│   ├── useFirstChartMark.ts  # Records the once-per-load `tvdash:first-chart` measure (ChartCard, Dashboard ratings)
│   ├── useClampOverflow.ts   # Does a line-clamped element truncate? (Show Detail "Show more")
│   ├── useDebouncedSave.ts   # Delayed saves flushed on unmount + pagehide (filters, Custom theme, notes)
│   ├── useScrollDirection.ts # Bottom-nav auto-hide (scroll direction, anchoring guard)
│   ├── useSidebarCollapsed.ts # tvdash-sidebar read / write
│   └── useStoreSelector.ts   # useSyncExternalStore with a selector (useTvData / useTvMeta / useShow)
├── data/
│   └── tvDataStore.ts        # The data store: saved copy / site CSV / local file / demo, refresh, openFile; one source epoch
├── routes/
│   ├── pages.ts               # The one page table (key, path, loader, nav label + icon + go-to key, parent, title) — a new page = one row
│   ├── search.ts              # Typed search params: a URL codec per page (Shows, Statistics), pageLink() — the one maker of a page URL with a query
│   ├── KeptPage.tsx           # Dashboard / Shows render through it: kept alive (hidden) behind Show Detail (<Activity> + a location context), one instance per visit, its own page-error boundary
│   ├── CanonicalPath.tsx      # One spelling per page URL (replace) + the table's alias routes (ALIAS_ROUTES)
│   ├── pageTitle.ts           # pageTitleFor: the header + tab title from the matched page row
│   ├── matchPage.ts           # Pathname → table row (matchPage), pathOf / rowOf, the selected nav item (navKeyFor)
│   ├── paths.ts               # Typed routes: PagePath / ShowPath / ShowsTo / AppTo, showPath(tvId)
│   ├── useGo.ts               # useGo(): typed navigation — the one useNavigate caller
│   └── pageLoaders.ts         # Route lazy loaders (lazyPage), prefetchPage(), idle prefetch policy (Data Saver / 2G)
├── types/
│   ├── filters.ts             # Filters, SortKey (Shows page)
│   ├── personal.ts            # PersonalEntry / PersonalData / MineFilter
│   ├── types.test.ts          # Type-level guarantees (expectTypeOf + @ts-expect-error, checked by tsc -b)
│   ├── series.ts              # TvSeries (read-only; unknown = null), TvData, TvId / IsoDate brands, TvSeriesView, Bucket rows (+ BUCKET_KEYS)
│   └── theme.ts               # Theme / ThemeDef / ThemeName / Tier / ChartColors, THEME_NAMES, CUSTOM_THEME (import-free)
├── utils/
│   ├── a11y.ts                # activateOnKey (Enter/Space for role="button")
│   ├── chunkReload.ts         # Stale page-code detection + one-reload-per-30s guard
│   ├── breakpointStore.ts     # Shared matchMedia store behind useBreakpoints (one list per query, one store per query set)
│   ├── color.ts               # Hex / RGB / HSL conversion, withAlpha, WCAG contrast (Custom palette, theme contract)
│   ├── csvCache.ts            # IndexedDB (v3): saved CSV text + confirmation record, remembered local file (rememberLocalFile), readBoot
│   ├── csvFetch.ts            # One CSV request: text + validators / 304, web-page detection
│   ├── csvInput.ts            # CsvInput (string | Blob) + csvSize / csvText — the parse input (worker-safe)
│   ├── csvResource.ts         # A CSV URL's fetch lifecycle: retries, timeout, refresh, staleness
│   ├── dataError.ts           # Load error kinds + the error screen's title / hint per cause
│   ├── dataSourceEvents.ts    # "Open a CSV file" request, CSV file check, open-result toasts
│   ├── debounce.ts            # Keyed debouncer (pure, injectable timers)
│   ├── dashboardLayout.ts     # Dashboard section order / visibility (parse, move, hide)
│   ├── derive.ts              # Stats and chart data helpers
│   ├── format.ts              # Display formatters (en-US numbers / dates, durations, "2 minutes ago")
│   ├── download.ts            # downloadBlob: save text as a file via a temporary Blob URL
│   ├── errorMessage.ts        # Error → readable message (never throws)
│   ├── exportData.ts          # Shows CSV / Statistics JSON export (pure)
│   ├── filterPresets.ts       # Saved Shows views: parse / add / remove / default name
│   ├── fuzzy.ts               # Not-found suggestions: show-name and page-path matching
│   ├── gridNav.ts             # Shows grid arrow-key target index
│   ├── hash.ts                # hashWarnings (FNV-1a) — remembered CSV-warning dismissal
│   ├── insights.ts            # Dashboard / Statistics insights (numbers only)
│   ├── loadTiming.ts          # tvdash:* performance measures (fetch / parse / first data / first chart)
│   ├── lookup.ts              # Own-key lookup for CSV-derived keys
│   ├── milestones.ts          # Dashboard milestone tracks + progress
│   ├── pageTitle.ts           # APP_NAME + normalizePath (a leaf module: e2e imports it)
│   ├── picker.ts              # "What should I watch?" pool + weighted pick (RNG injected)
│   ├── platform.ts            # isMac + Ctrl / ⌘ shortcut labels
│   ├── posterColor.ts         # Poster dominant color + contrast-safe hero tint
│   ├── posterUrl.ts           # TMDB poster renditions + srcset
│   ├── progress.ts            # Per-show progress: progressOf, progressShare, episodesLeft, minutesLeft
│   ├── viewTransitions.ts     # handleSkippedViewTransitions(): an interrupted page transition logs no unhandled AbortError
│   ├── signal.ts              # createSignal(): a request from anywhere to the action's owner (quick switcher, open file, refresh)
│   ├── quickSwitcherEvents.ts # "Open the quick switcher" request (header button → GlobalShortcuts)
│   ├── responsiveColumns.ts   # Column count from breakpoint tiers (pure)
│   ├── retry.ts               # Transient-failure rule, retry delays, timeout signal, anySignal
│   ├── reuseRows.ts           # Keep unchanged rows' objects across a reload
│   ├── searchFocus.ts         # Shows search id + the `/` shortcut's one-shot focus request
│   ├── serviceWorker.ts       # Activate a waiting service worker (crash screen Reload)
│   ├── parseCsvAsync.ts       # parseSeriesCsv off the main thread for big files (worker, fallback)
│   ├── parseSeriesCsv.ts      # Pure CSV → TvSeries[] parsing + row validation (structured warnings)
│   ├── personal.ts            # Personal notes: validation, edits, merge, export / import, Mine filter
│   ├── settings.ts            # localStorage persistence, versioned migrations, subscribeSettings (cross-tab), resetSettings / ?reset
│   ├── settingsSchema.ts      # The persisted-settings table: readSetting / writeSetting (typed, validated)
│   ├── shallowEqual.ts        # Own-key shallow compare (the data / meta selectors)
│   ├── showFilters.ts         # Shows list: saved-filter validation, search index, filter + sort (pure)
│   ├── showsLink.ts           # showsLink: safe link to Shows filtered by one data value (genre / status / search)
│   ├── statsNav.ts            # Chart drill-down targets (drillTo)
│   ├── chartTabs.ts           # Statistics chart groups (CHART_TABS, isChartTab)
│   ├── suggestions.ts         # Show / actor / creator suggestions (quick switcher + Shows search)
│   ├── tvId.ts                # parseTvId: route param / outside value → TvId (canonical positive integers)
│   └── tvIndex.ts             # Per-data index: show by id, per-show views (progress, watch position, time left), search text
├── workers/
│   └── parseCsv.worker.ts     # Parses a big CSV off the main thread, row by row, with progress
├── demo/
│   ├── demoCsv.ts             # Demo library: dev `?data=demo` / `?data=demo-edge`, the public demo's CSV
│   └── demoLibrary.ts         # Seeded generator: ~140 fictional shows, the same on every build
├── components/
│   ├── AppLayout.tsx          # Sider + Header + Content shell (#app-content)
│   ├── AppLogo.tsx            # Theme-colored SVG TV mark (sidebar)
│   ├── BottomNav.tsx          # Mobile bottom nav (hides on scroll-down)
│   ├── charts/                # Chart table (CHARTS, chartCount), chartRows, ChartCard, ChartActions,
│   │                          #   ChartTableView, ExpandedChart, AnimatedPie, tooltipProps
│   ├── ChartsSection.tsx      # 16 Recharts charts in 4 tabs (rendered from the chart table)
│   ├── CsvWarningBanner.tsx   # Skipped CSV rows: Show all, Copy, remembered dismissal
│   ├── DataGate.tsx           # Loading (page skeleton) → error (cause-specific) → data prelude for every data page
│   ├── DataSourceButton.tsx   # Header Data panel: current source, open a CSV, back to the site's data
│   ├── FileDropOverlay.tsx    # Drop a CSV anywhere on the window
│   ├── PersonalDataActions.tsx # Data panel: export / import / delete your notes, backup + persistence status
│   ├── ErrorState.tsx         # Shared error alert with retry
│   ├── FilterBar.tsx          # Search (+ suggestions), filters, sort; phone drawer, live result count
│   ├── FilterPresets.tsx      # Saved Shows views (chips) + Save view dialog
│   ├── FilterLink.tsx         # Real <a> to a filtered Shows list (Show Detail tags, Dashboard bars)
│   ├── GlobalShortcuts.tsx    # Registers the keyboard shortcuts (useHotkeys) + opens the cheat sheet
│   ├── LoadingState.tsx       # Generic loading spinner (DataGate's default fallback)
│   ├── skeletons/             # Page-shaped loading placeholders (one per data page + SkeletonFrame)
│   ├── NavProgress.tsx        # Top progress bar while the next page's code loads
│   ├── OfflineNotice.tsx      # "Offline — showing saved data" notice
│   ├── OpenProgressChip.tsx   # "Reading <name>… N%" while a big local file parses
│   ├── PosterThumb.tsx        # Poster image (+ TMDB srcset, fade-in) + placeholder fallback (empty or 404 URL)
│   ├── PosterPlaceholder.tsx  # Missing poster: the show's initials over a genre-tinted gradient
│   ├── QuickSwitcher.tsx      # Ctrl/⌘ K dialog: jump to a show, person, page or command
│   ├── QuickSwitcherButton.tsx # Header Search button
│   ├── RefreshDataButton.tsx  # Header Refresh data (background reload, "Loaded … ago")
│   ├── StaleDataNotice.tsx    # "Showing saved data — it may be out of date" + Retry
│   ├── RootErrorBoundary.tsx  # Shell crash → plain recovery screen (Reload / Reset saved settings)
│   ├── RouteErrors.tsx        # Route error elements: PageError (in-layout), RootRouteError (→ RootErrorBoundary)
│   ├── ShortcutsHelp.tsx      # `?` keyboard shortcut cheat sheet (Modal)
│   ├── ShowCard.tsx           # Show card: link, progress, Completed mark, hover preview
│   ├── ShowGrid.tsx           # Responsive CSS-grid of ShowCards (roving focus, windowed for "All")
│   ├── ShowLink.tsx           # The one link to /shows/<id> (prefetch, cross-fade; plain={false} keeps the link look)
│   ├── StatCard.tsx           # Shared stat tile: info button, optional link, count-up
│   ├── StatusTag.tsx          # Status tag: preset color, icon, label, description tooltip (+ statusIcon for legends / bars)
│   ├── StatsBar.tsx           # Statistics' 12 stat tiles
│   ├── ThemeToggle.tsx        # Theme selector (with previews) + Custom controls
│   └── UpdatePrompt.tsx       # Service worker registration + "New version available — Reload"
└── pages/
    ├── dashboard/             # Dashboard sections: Highlights, ContinueWatching, RecentlyWatched,
    │                          #   SidebarTabs, NotStartedList, ExploreCards, ShowRowCard, WatchPicker,
    │                          #   Milestones, CustomizeDrawer, sections.ts (the section table)
    ├── DashboardPage.tsx      # Overview: gate + memos + section layout
    ├── NotFoundPage.tsx       # Catch-all 404 route (page suggestion + SearchShowsForm)
    ├── showDetail/            # WatchOrderNav, PersonalCard ("Your take"), heroLayout (hero + its skeleton)
    ├── ShowDetailPage.tsx     # Full show detail
    ├── ShowsPage.tsx          # Filtered, paginated show grid
    └── StatisticsPage.tsx     # StatsBar + ChartsSection

public/
├── tv.svg                     # Favicon + source of the PWA icons
├── pwa-*.png, apple-touch-icon.png # Generated app icons (192 / 512 / maskable)
└── tv_series.csv              # Your data (gitignored)

tools/                         # The CSV generator (deps in requirements*.txt, ruff / mypy / pytest config in pyproject.toml)
├── series-search.py           # Entry: the window, or a command (add / list / refresh / undo / import)
├── tvdash_gen/                # core.py (TMDB, CSV, rows — no Tk), gui.py (window), cli.py, importer.py, theme.py
├── tests/                     # pytest for core, CLI and import (fake TMDB, synthetic exports, no Tk)
└── test_series_search.py      # Tk-driven window check (npm run test:gen)

docs/                          # IDEAS.md, BUG_BACKLOG.md, features.txt, Claude_History.md, screenshots/

scripts/
├── run-python.mjs             # Finds python / py / python3 for test:gen
├── analyze.mjs                # npm run analyze (bundle treemap)
├── bundle-budget.mjs          # CI: chunk gzip sizes vs bundle-budget.json
├── flaky-summary.mjs          # CI: e2e tests that passed only on retry
├── copy-404.mjs               # build:pages deep-link fallback
└── write-demo-csv.mjs         # build:demo: the demo library as dist/tv_series.csv
```

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server (localhost only) |
| `npm run dev:lan` | Start dev server on the local network (phone testing) |
| `npm run build` | Type-check + production build |
| `npm run preview` | Preview production build (localhost only) |
| `npm run preview:lan` | Preview it on the local network (e.g. the PWA on a phone) |
| `npm run test` | Run unit tests (Vitest) |
| `npm run test:coverage` | Unit tests with v8 coverage + the `src/utils` / `src/hooks` floors (CI) |
| `npm run e2e` | Run browser e2e tests (Playwright) |
| `npm run e2e:pwa` | Run the PWA / offline e2e suite (builds first) |
| `npm run e2e:subpath` | Run the sub-path deploy e2e suite (builds with `--base=/sub/` first) |
| `npm run e2e:visual` | Compare every page's first screen (Statistics: each tab's charts) over the demo build with the committed baselines (`e2e/__visual__/`, per platform — win32 committed; local, opt-in). `-- --update-snapshots` approves a deliberate change |
| `npm run build:pages` | Build for GitHub Pages at `/tv-dash/`, with `404.html` deep-link fallback |
| `npm run build:demo` | `build:pages` + the synthetic demo library as `dist/tv_series.csv` (the live demo) |
| `npm run test:gen` | Check `tools/series-search.py` (Tk, local only) |
| `npm run lint` | ESLint |
| `npm run analyze` | Production build + bundle treemap (`reports/bundle-stats.html`) |
| `npm run format` | Prettier (`src`, `e2e`, `scripts`, root configs); `format:check` is the CI check |

## Project Docs

| File | Holds |
|------|-------|
| [CLAUDE.md](CLAUDE.md) | Lean working rules for AI agents / contributors (conventions, must-nevers, commands) |
| [docs/Claude_History.md](docs/Claude_History.md) | The detailed reference behind those rules: per-subsystem notes, version history, rationale, past bugs, full test inventory |
| [CHANGELOG.md](CHANGELOG.md) / [docs/features.txt](docs/features.txt) | Release notes / user-facing feature list |
| [docs/IDEAS.md](docs/IDEAS.md) / [docs/BUG_BACKLOG.md](docs/BUG_BACKLOG.md) | Open ideas / known bugs |
| `openspec/` | Behavior specs + change proposals |

## Future Improvements

Ideas, not commitments — the full ranked list (P1 / P2 / P3 per module) is in [docs/IDEAS.md](docs/IDEAS.md), known bugs in [docs/BUG_BACKLOG.md](docs/BUG_BACKLOG.md). Highlights:

- New episodes since you last watched, and the season in progress on Continue Watching (Dashboard)
- Personal data that survives a cleared browser (persistent storage, a backup nudge, auto-backup to a file)

## License

[MIT](LICENSE)
