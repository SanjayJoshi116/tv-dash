## 1. Conditional refresh

- [x] 1.1 `useTvDataSource`: store `ETag` / `Last-Modified` from each 200; refresh sends `If-None-Match` / `If-Modified-Since`; 304 → `loadedAt` only, resolves `true`; full load stays unconditional
- [x] 1.2 Callers that don't want a message ignore `refresh()`'s result (no `silent` option needed); tests: validators sent, 304 keeps the same `data` array + moves `loadedAt`, no validators → plain request, 304 without data → failure

## 2. Refresh on visible

- [x] 2.1 `src/hooks/useRefreshOnVisible.ts` (visible + ready + online + age ≥ 30s → silent refresh; one listener, latest values in a ref) + jsdom test with fake timers (age below / above, offline, not ready, hidden)
- [x] 2.2 Wire it in `TvDataProvider`

## 3. Dev live reload

- [x] 3.1 `tvdash-csv-watch` plugin in `vite.config.ts` (`apply: 'serve'`, watch `publicDir/CSV_FILE` add + change, custom `tvdash:csv` event, suppress Vite's own reload)
- [x] 3.2 `TvDataProvider`: `import.meta.hot.on('tvdash:csv')` → debounced silent refresh (cleanup with `off`)

## 4. Tests

- [x] 4.1 e2e `shell.spec.ts`: hide the page (`visibilityState` override + event) → served CSV changes → >30s via clock → visible → new show, no skeleton, URL kept; < 30s → no CSV request; failing route → old data, no message
- [x] 4.2 e2e: dev server answers with `ETag`; a second refresh with an unchanged CSV gets 304 (request header present)
- [x] 4.3 `pwa.spec.ts`: refresh under the service worker with an unchanged CSV still works (304 or 200)

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build` (+ `dist/` has no `tvdash:csv` string), `npm run e2e`, `npm run e2e:pwa`
- [x] 5.2 `CLAUDE.md` (data flow: auto-refresh, validators, dev plugin), `IDEAS.md` (remove the two ideas; Hooks "Always revalidate" narrowed), `CHANGELOG.md`, `features.txt`, README (dev live reload), version 0.4.68
