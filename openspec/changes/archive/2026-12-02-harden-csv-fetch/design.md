## Context

`useTvDataSource.fetchCsv(signal, init)` is the one fetch of the site's CSV: the full load (`fetchData`, also Retry) calls it with no `cache` option; the background `refresh` with `cache: 'no-store'` + our own validators. Errors are classified by stage (`HttpError` from `fetchCsv`, `ParseStageError` from `apply`, timeout flag, else network) and rendered by `describeDataError` (`utils/dataError.ts`), whose 404 row carries `action: 'open-file'` → `DataGate`'s `#error-open-file`. Since 0.4.77 the service worker no longer touches the CSV.

## Goals / Non-Goals

**Goals:** a web page instead of the CSV reads as "not found" everywhere a 404 does; full loads revalidate.

**Non-Goals:** checking local files for HTML (they go through `isCsvFile` + the parser and already fail with a parse reason); changing the refresh's `no-store` + own-validators scheme.

## Decisions

- **Detect in `fetchCsv`, throw `HttpError(404, …)`.** Classification stays by stage: an HTML body becomes the same `HttpError` kind as a real 404, so `describeDataError`, `DataGate`'s action and the refresh's failure path need no new branch. The `statusText` passed is a fixed `"Not Found (the server answered with a web page)"` so Copy details says what happened; `httpStatusLine` already prefers a non-empty status text. Alternative — a new `TvDataError` kind `'html'` — would need a row in `describeDataError` duplicating the 404 copy; rejected.
- **Sniff the body, not the header.** `looksLikeHtml(text)` (pure, `utils/dataError.ts` or a tiny `utils/htmlSniff.ts`): strip a leading BOM, `trimStart`, lower-case the first 15 chars, match `<!doctype html` or `<html`. Some hosts label CSV as `text/html` / `text/plain`; a CSV's first line is the column header, so it can never start with `<`. Only the first few hundred characters are inspected — no cost for big files.
- **Full load: `cache: 'no-cache'`.** The browser sends its own conditional request for its cached copy and serves that copy only after a 304; nothing else in the load changes (still unconditional from our side, so the "unexpected 304" guard stays). Refresh keeps `no-store` + `conditionalHeaders` (it needs our validators, which `no-store` makes the browser not add). Alternative `no-store` on the full load too: would always re-download even when unchanged; rejected.
- **Vite dev fallback:** verify during implementation whether `fetch('/tv_series.csv')` with the file absent gets `index.html` from Vite's SPA fallback (`Accept: */*`). Either way the sniff covers it; the finding goes into CLAUDE.md.

## Risks / Trade-offs

- [A CSV whose first cell legitimately starts with `<html`] → impossible for this file (fixed header `Name,…`/`CSV_COLUMNS` order); a hand-edited header would already fail the required-columns check.
- [`no-cache` on a server without validators] → the browser simply downloads again; same as today's worst case.
