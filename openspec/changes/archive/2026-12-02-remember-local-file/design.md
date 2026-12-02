## Context

`openFile` builds `base = { name, size, openedAt, lastModified }` and a local `write(content)` that tries with the handle then without; the queued op tries `{ blob: file }`, then `file.text()` and `{ text }`, checking `chosen.aborted` between. `LocalSource` is `base & ({ blob } | { text })`. Boot reads it and passes `local.blob ?? local.text` to `apply`.

## Goals / Non-Goals

**Goals:** the store says "remember this file" and gets a boolean; boot gets `content: CsvInput`. IndexedDB storage limits live only in `csvCache.ts`.

**Non-Goals:** changing the stored record (no DB version bump); changing `localQueue` ordering (the store still queues the call).

## Decisions

- **Signature:** `rememberLocalFile(file: File, meta: { openedAt: number }, opts?: { handle?: FileSystemFileHandle; signal?: AbortSignal }): Promise<boolean>`. `name` / `size` / `lastModified` come from the `File`. The store passes its `chosen` epoch signal; the function checks `signal?.aborted` before each write and after `file.text()`.
- **Cascade order** unchanged: Blob + handle, Blob, text + handle, text. `file.text()` is read at most once, only when both Blob writes failed.
- **Read shape:** `RememberedFile = { name; size; openedAt; lastModified?: number; handle?: FileSystemFileHandle; content: CsvInput }`. `readLocalSource` and `readBoot().local` return it; `isLocalSource` still validates the stored record, then one `toRemembered()` maps it.
- **`writeLocalSource`** stays exported as the single-write helper (tests seed records with it — the old-format and malformed-record tests need exact records); the app calls only `rememberLocalFile`. `deleteLocalSource` unchanged.

## Risks / Trade-offs

- [The write-order test mocks `writeLocalSource` to hold a write] → it mocks the private writer through `rememberLocalFile`'s module, or holds `rememberLocalFile` itself; the order guarantee is the store's `localQueue`, which doesn't change.
- [Abort mid-cascade] → a write that already started still lands (IndexedDB can't cancel), exactly as today; the following `switchToSiteData` delete is queued after it.
