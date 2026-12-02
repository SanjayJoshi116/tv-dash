## 1. Cache module

- [x] 1.1 Add `fake-indexeddb` devDependency (`npx -y npm@10 install`; check the lock per CLAUDE.md)
- [x] 1.2 `src/utils/csvCache.ts` (`readCachedCsv` / `writeCachedCsv` / `deleteCachedCsv`; the database delete lives in `resetSettings` — `settings.ts` stays import-free, key = URL, 1s open guard, never throws) + `csvCache.test.ts` (round trip, per-key, blocked / throwing `indexedDB`, missing `indexedDB`)

## 2. Boot + revalidate

- [x] 2.1 `useTvDataSource`: cache read on mount → apply (parse failure → delete + full load) → validators from the entry → silent refresh; miss → full load
- [x] 2.2 Write the cache after each successful 200 apply (unchanged text → `savedAt` only); 304 updates `savedAt`
- [x] 2.3 Meta `fromCache` + `revalidateFailed` (set by a refresh that fails while the saved copy is unconfirmed, cleared on any success); `loadedAt` = `savedAt` until revalidated
- [x] 2.4 Tests: cache hit renders ready without loading, revalidation replaces / 304 keeps, failure keeps data + `revalidateError`, corrupt entry → full load + deleted, no cache → unchanged behavior, `refetch` writes the cache

## 3. UI + reset

- [x] 3.1 `StaleDataNotice` (relative saved time, Retry → `refresh()`, hidden offline) in `AppLayout` above the warning banner
- [x] 3.2 `resetSettings()` deletes the database; asserted in `csvCache.test.ts` (fake IndexedDB)

## 4. Tests

- [x] 4.1 e2e: load once, reload with the CSV route held → shows visible, no skeleton; release with a changed CSV → new show
- [x] 4.2 e2e: reload with the CSV route failing 500 → saved shows + `#stale-data-notice`, Retry with the route fixed → notice gone
- [x] 4.3 e2e: `?reset` → next load shows the skeleton (no saved copy); `skeletons.spec.ts` / `titles.spec.ts` held-CSV cases use a fresh context (no saved copy) — check they still hold
- [x] 4.4 `pwa.spec.ts`: offline reload still works (cache start + SW)

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run e2e:pwa`, `npm run e2e:subpath`
- [x] 5.2 `CLAUDE.md` (data flow: cache start / `revalidateError`; storage: IndexedDB `tvdash` is the one non-localStorage store, reset deletes it), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README troubleshooting, version 0.4.69
