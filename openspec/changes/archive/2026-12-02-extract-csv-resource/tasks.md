## 1. Fetch helpers

- [x] 1.1 `src/utils/csvFetch.ts` (`fetchText`, conditional headers, HTML sniff, `HttpError`) moved out of `useTvDataSource`; `csvFetch.test.ts` (200 + validators, 304, 404, HTML body, headers sent per validators)

## 2. Resource hook

- [x] 2.1 `src/utils/csvResource.ts` `createCsvResource` (plain object: controllers, retry loop, timeouts, refresh de-dup, `lastText` / validators, error classification, `load` / `refresh` / `cancel` / `seed` / `dispose`) + `src/hooks/useCsvResource.ts` thin wrapper (latest callbacks, dispose on unmount, StrictMode-safe re-create)
- [x] 2.2 `csvResource.test.ts` (node, no React) + a short `useCsvResource.test.ts` (wrapper: dispose on unmount, StrictMode remount works) with a stub parser: stale load ignored, `load` supersedes `refresh`, concurrent `refresh` → one request, 304 → `onUnchanged`, unchanged text → no parse, broken text never recorded, timeout, retry, unmount / retained callback no-op

## 3. Data source

- [x] 3.1 `useTvDataSource` uses the resource for the site's CSV (full load, Retry, refresh, saved-copy start via `seed` + `refresh`); keeps generations, local files, demo, follow / reconnect
- [x] 3.2 `useTvDataSource.test.ts` passes with no edits; `TvDataProvider.test.tsx`, `pages.test.tsx` green

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (`data-cache`, `data-source*`, `shell`), `npm run e2e:pwa` — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 4.2 `CLAUDE.md` (data flow: `useCsvResource` owns the fetch lifecycle, `useTvDataSource` the sources), `IDEAS.md` (remove the P3 idea), `CHANGELOG.md`, `features.txt` header, version 0.4.85
