## 1. Parsing

- [x] 1.1 `src/workers/parseCsv.worker.ts` + `src/utils/parseCsvAsync.ts` (threshold, no-`Worker` and worker-error fallback, terminate after) + tests (small text → sync path, result equals `parseSeriesCsv`)
- [x] 1.2 `useTvDataSource.apply` async via `parseCsvAsync`; stale checks still drop superseded results (tests)

## 2. Source model + persistence

- [x] 2.1 `csvCache.ts` db v2 with the `source` store (`readLocalSource` / `writeLocalSource` / `deleteLocalSource`) + tests (upgrade from v1 keeps the `csv` store)
- [x] 2.2 `DataSource` in meta; boot order demo (dev) → local → site (cache start); `openFile(file)` (size / type checks, parse, persist, publish; failure leaves state); `switchToSiteData()`; `opening` flag
- [x] 2.3 `refresh()` / auto-refresh / dev reload only for `site`; tests for each source transition (site → local → site, local parse failure at boot → site, open failure keeps data + source)

## 3. UI

- [x] 3.1 `DataSourceButton` (`#data-source`, popover: source line, `#data-source-open` "Open CSV file…" / "Open again", `#data-source-site` "Use the site's data", hidden `#data-source-file` input, Local badge, success / failure messages)
- [x] 3.2 `FileDropOverlay` (window drag events, depth counter, Files only, first `.csv`)
- [x] 3.3 `RefreshDataButton` disabled + tooltip for local / demo; `DataGate` 404 → "Open a CSV file…" (`requestOpenFile()` event)

## 4. Demo

- [x] 4.1 `src/demo/demoCsv.ts` (own row helper + `csv()`); `?data=demo` dev-only via dynamic import

## 5. Tests

- [x] 5.1 e2e `data-source.spec.ts`: file chooser → shows replaced + URL kept + Data shows the name; reload keeps it (no CSV request); Use the site's data → site shows; drop via synthetic `DataTransfer`; missing-columns file → message + old data; 21 MB file refused; 404 route → "Open a CSV file…" works; Refresh disabled while local
- [x] 5.2 e2e: `?data=demo` on the dev server → demo shows, `/` afterwards → `TEST_CSV`
- [x] 5.3 `e2e:subpath` / `e2e:pwa` unaffected (run)

## 6. Verify & docs

- [x] 6.1 `npm run lint`, `npm test`, `npm run build` (+ `dist/` has neither the demo module nor `Harbor Lights`), `npm run e2e`, `npm run e2e:pwa`, `npm run e2e:subpath`
- [x] 6.2 `CLAUDE.md` (data flow: sources, worker, demo; form-field ids; untrusted-text rule covers local files), `IDEAS.md` (remove the three ideas; Hooks "Streaming parse" note), `CHANGELOG.md`, `features.txt`, README (open your own CSV), version 0.4.70
