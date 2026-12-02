## 1. IndexedDB plumbing

- [x] 1.1 `runTx` accepts several stores (`op` gets the transaction); single-store callers unchanged; `idb` tests for both forms (covered through `csvCache.test.ts` — single-store `run` and multi-store reads / writes; there is no separate `idb.test.ts`)
- [x] 1.2 `csvCache.ts`: DB v3 with `csvMeta`; read merges a matching meta; `writeCachedCsv` (text + meta, one transaction) / `confirmCachedCsv` (meta only); `deleteCachedCsv` clears both
- [x] 1.3 `readBoot(key)`: one readonly transaction, site records only without a valid local file
- [x] 1.4 `csvCache.test.ts`: v2 → v3 keeps both stores, meta-only write leaves the text, mismatched meta ignored (legacy fields used), `readBoot` with / without a local file (site text not read — spy or count requests), no / throwing / hanging IndexedDB → empty, reset deletes

## 2. Store

- [x] 2.1 Remember the current text's `savedAt` (boot read / last text write); `publish` → `writeCachedCsv` when `parsed` changed, else `confirmCachedCsv`
- [x] 2.2 Boot uses `readBoot`
- [x] 2.3 Store tests: 304 / same-text 200 → meta write only; changed 200 → text write; instant start reads `savedAt` from a newer meta

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (`data-cache`, `data-source`), `npm run e2e:pwa`
- [x] 3.2 `Claude_History.md` + `CLAUDE.md` if a rule changed (Saved CSV copy: layout, v3, boot read), `IDEAS.md` (remove P2 + P3 ideas), `CHANGELOG.md`, `features.txt`, version 0.4.93
