## 1. Detect a web page instead of the CSV

- [x] 1.1 Pure `looksLikeHtml(text)` (BOM, leading whitespace, case; `<!doctype html` / `<html`) + unit tests (CSV header, empty, `<html lang>`, BOM + spaces, `<!DOCTYPE HTML>`)
- [x] 1.2 `fetchCsv` throws `HttpError(404, 'Not Found (the server answered with a web page)')` for an HTML body; confirm `describeDataError` / `httpStatusLine` give the not-found title, hint, `action: 'open-file'` and a Copy details line naming the web page (`dataError.test.ts`)
- [x] 1.3 `useTvDataSource.test.ts`: full load with `index.html` → error kind http 404; a valid CSV labelled `text/html` loads; background refresh with HTML → resolves `false`, data kept, `revalidateFailed` when showing the saved copy

## 2. Revalidate full loads

- [x] 2.1 `fetchData` passes `cache: 'no-cache'`; refresh unchanged (`no-store` + validators)
- [x] 2.2 Tests: the full load and Retry send `cache: 'no-cache'`; refresh still sends `no-store` + `If-None-Match`
- [x] 2.3 Check Vite dev's behavior for a missing `public/tv_series.csv` (HTML fallback or 404) and note it in CLAUDE.md

## 3. e2e

- [x] 3.1 `data-source.spec.ts`: the CSV route fulfilled with an HTML page (200) → "Data file not found" + `#error-open-file` → opening a file shows its data

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 4.2 `CLAUDE.md` (fetch: HTML sniff, `no-cache` full load), `IDEAS.md` (remove both P1 fetch ideas, narrow "Tests for the new behaviors", fix the stale NetworkFirst mention), `CHANGELOG.md`, `features.txt`, version 0.4.79
