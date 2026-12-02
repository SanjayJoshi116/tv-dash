## Why

Every server confirmation of the site CSV — a 304 or an unchanged 200, on every boot and on every tab return after 30s — rewrites the whole CSV text into IndexedDB only to move `savedAt` and the validators (~1–2 ms per MB of structured clone plus the disk write). At boot, the saved site copy and the remembered local file are read through two separate database opens, and the site text is read (and cloned) even when a remembered local file wins. Fifth of seven sequential changes from `IDEAS.md` → Hooks; covers P2 "Don't rewrite the saved copy to move `savedAt`" and P3 "Boot's two IndexedDB reads in one transaction" (both reshape `csvCache.ts`).

## What Changes

- The saved copy is split into the **text** (written only when the confirmed text changed) and a small **confirmation record** (`savedAt`, `etag`, `lastModified`), written on every confirmation. A confirmation record that doesn't belong to the stored text is ignored (the copy then reads as saved at its text's time, without validators).
- Boot reads the remembered local file and the saved site copy in **one read-only transaction**, and reads the site text only when there is no remembered local file.
- Existing saved copies (one combined entry) keep working: read as before, split on the next text write.
- No user-visible behavior changes (`skip_specs`): instant start, "Loaded N min ago", the stale notice and the reset behave as today.

## Capabilities

### New Capabilities
<!-- none — storage layout only -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/idb.ts` (`runTx` over several stores), `src/utils/csvCache.ts` (DB version 3 + `csvMeta` store; `readBoot()` → `{ local, site }`; `writeCachedCsv(key, entry, { textChanged })` or `confirmCachedCsv(key, meta)`), `src/data/tvDataStore.ts` (`publish` passes whether the text changed — `parsed !== null`; boot uses `readBoot`).
- Tests: `csvCache.test.ts` (v2 → v3 upgrade keeps both stores' data, meta-only write leaves the text untouched, mismatched meta ignored, `readBoot` skips the site text with a local file, failure / no IndexedDB → empty), store tests (a 304 writes only the meta — spy on the write), `resetSettings` still deletes the database.
- Docs: `Claude_History.md` + `CLAUDE.md` if a rule changed (Saved CSV copy: value shape, db version 3), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.93.
