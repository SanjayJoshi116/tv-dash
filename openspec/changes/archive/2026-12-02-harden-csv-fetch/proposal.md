## Why

Two gaps in how the site's CSV is fetched. SPA hosts (Netlify / Vercel / GitHub Pages rewrites, possibly Vite dev's HTML fallback) answer a missing `tv_series.csv` with `200` + `index.html`; the parser then says "The data file couldn't be read" (missing columns) instead of "Data file not found", and the error never offers "Open a CSV file…". And the first visit (no saved copy) and Retry still use the default HTTP cache, so a static host with heuristic caching can hand back a stale CSV with no revalidation at all. First of nine sequential changes from `IDEAS.md` → Hooks; covers the two P1 fetch ideas ("Detect CSV missing → got index.html", "Always revalidate the CSV") and their part of "Tests for the new behaviors".

## What Changes

- A CSV response that is really a web page (a body starting with `<!doctype html` or `<html`, after whitespace / a BOM — the `Content-Type` alone isn't trusted) is treated as **not found**: same title, hint and "Open a CSV file…" action as a 404, with Copy details saying the server answered with a web page.
- A background refresh that gets a web page fails like any other failed refresh (data kept), never parses it.
- The full load (first visit without a saved copy, and Retry) asks the server to revalidate (`cache: 'no-cache'`): an unchanged file costs a 304 inside the browser's cache, a changed one is downloaded. The background refresh keeps its own validators (`no-store` + `If-None-Match` / `If-Modified-Since`).
- `IDEAS.md`'s note that the service worker's NetworkFirst sits in front of the CSV is stale since 0.4.77 (the SW no longer handles the CSV) — corrected when the idea is removed.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `error-feedback`: "Data errors name their cause" — a web page received instead of the CSV counts as "not found".
- `data-freshness`: the full load always revalidates with the server.

## Impact

- `src/hooks/useTvDataSource.ts` (`fetchCsv`: HTML check before returning text; full load `cache: 'no-cache'`), `src/utils/dataError.ts` (the not-found message variant for a web page).
- Tests: `useTvDataSource.test.ts` (HTML body, with BOM + leading whitespace, upper case; a real CSV served as `text/html` still loads; `no-cache` passed on full load + Retry, refresh unchanged), `dataError.test.ts`; e2e `data-source.spec.ts` (CSV route answered with `index.html` → "Data file not found" + `#error-open-file`).
- Docs: `CLAUDE.md` (fetch rules), `IDEAS.md` (remove both ideas, narrow "Tests for the new behaviors"), `CHANGELOG.md`, `features.txt`, version 0.4.79.
