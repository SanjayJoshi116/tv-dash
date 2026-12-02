## Context

`csvCache.ts`: DB `tvdash` v2, stores `csv` (key `CSV_URL` → `{ text, savedAt, etag, lastModified }`) and `source` (key `local` → remembered file). `runTx(spec, store, mode, op)` (`idb.ts`) opens, runs one transaction on one store, closes. The store's `publish` writes `writeCachedCsv(CSV_URL, { text, savedAt: at, ...validators })` for every `origin === 'network'` publish; `parsed === null` there means the resource saw a 304 or the same text. Boot calls `readCachedCsv` and `readLocalSource` in parallel (two opens), using the site copy only without a local file.

## Goals / Non-Goals

**Goals:** a confirmation writes O(100 bytes), not the CSV; boot does one open and skips the site text when a local file wins.

**Non-Goals:** changing what counts as confirmed, when the stale notice shows, or the reset; compressing the text.

## Decisions

- **Layout (DB v3):** `csv` keeps `{ text, savedAt, etag, lastModified }` (`savedAt` = when this text was confirmed, the text's identity); new store `csvMeta` (key `CSV_URL` → `{ textSavedAt, savedAt, etag, lastModified }`). A meta record applies only when `textSavedAt === csv.savedAt`; otherwise the `csv` entry's own fields are used (legacy entries and a failed text write both fall back safely — never validators of another text). The upgrade only creates the store (`idb.ts` already creates missing stores), so v2 data survives.
- **Writes:** text changed (`parsed !== null`) → one readwrite transaction over `csv` + `csvMeta`: text entry with `savedAt: at`, meta with `textSavedAt: at`. Unchanged → meta only, `textSavedAt` copied from the text entry the data came from (the store remembers it: the `savedAt` read at boot or written last; kept beside `fromCache`). Alternative — meta under a second key in `csv`: no upgrade, but a `getAll` / clear of `csv` would mix shapes; a store is clearer and costs nothing.
- **`runTx` over several stores:** `store: string | readonly string[]`; `op` receives the `IDBTransaction` when given an array (single-store calls unchanged).
- **Boot read:** `readBoot(key)` — one readonly transaction over `source`, `csv`, `csvMeta`: `get(local)`; in its `onsuccess`, only if absent / invalid, `get(key)` on `csv` and `csvMeta`. Resolves `{ local: LocalSource | null; site: CachedCsv | null }`. This gets both IDEAS options at once — one open *and* no site-text clone when a local file wins — with no extra latency (same transaction). `fetchTimer` timing of the read stays as today.
- **Delete:** `deleteCachedCsv` removes both records in one transaction.

## Risks / Trade-offs

- [The remembered `textSavedAt` drifts from the stored text (another tab wrote a new text)] → the meta then doesn't match and is ignored at the next read: the copy reads with its own older `savedAt` / validators — at worst one unconditional refresh, never wrong data.
- [A v3 database opened by an older build (v2 open on a v3 db fails with VersionError)] → `openIdb` already resolves `null` on error: the old build simply has no saved copy (same as private mode). Rollback = acceptable.
