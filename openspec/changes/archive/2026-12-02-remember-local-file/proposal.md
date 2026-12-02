## Why

`openFile` in `tvDataStore.ts` tries up to four IndexedDB writes (Blob + handle, Blob, text + handle, text) and so has to know what IndexedDB can and can't store. That knowledge belongs to `csvCache.ts`. Likewise boot unpacks `local.blob !== undefined ? local.blob : local.text` because `readLocalSource` returns the stored shape. Second of six sequential changes from `IDEAS.md` → Hooks; covers P2 "`writeLocalSource` owns its fallbacks". Builds on `store-lifecycle-on-epoch`.

## What Changes

- New `rememberLocalFile(file, meta, { handle?, signal? })` in `csvCache.ts`: does the cascade (Blob + handle → Blob → text + handle → text) and resolves whether the file was remembered. Reading the text for the fallback, and stopping when `signal` aborts, happen there.
- `readLocalSource` / `readBoot` return a normalized remembered file: `{ name, size, openedAt, lastModified?, handle?, content: CsvInput }` — no `blob ?? text` unpacking at boot. The stored record format is unchanged (old text entries still read).
- `writeLocalSource` stays only as the single-write helper tests seed records with; the app calls `rememberLocalFile`.
- No user-visible behavior changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/csvCache.ts` (`rememberLocalFile`, normalized read), `src/data/tvDataStore.ts` (`openFile`'s queued write, boot's local branch).
- Tests: `csvCache.test.ts` (cascade order; a Blob refused → text stored; handle refused → stored without; aborted signal → nothing written), `tvDataStore.localQueue.test.ts` (mocks `rememberLocalFile` instead of `writeLocalSource`), boot tests reading old text entries.
- Docs: `Claude_History.md` (Persistence / local file), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.97.
