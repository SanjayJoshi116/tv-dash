## Decisions

- **Storage**: new object store / key `recent-local` in IndexedDB `tvdash` (`utils/idb.ts`, `runTx`, plumbing never throws): `{ id, name, size, openedAt, lastModified, content: Blob, handle? }[]`, newest first, max 5 and a total-size cap (e.g. 40 MB; oldest dropped). Written after `rememberLocalFile` resolves `true` (same queue). Remember a local file only via `rememberLocalFile` (CLAUDE.md) — the recent list is a second record fed from it, never a separate remember path.
- **Deferred delete**: `switchToSiteData()` keeps the epoch semantics (source changes at once), but queues the `deleteLocalSource` behind a `pendingForget` that the UI resolves: `confirmForget()` on toast close, `undoSwitch()` on Undo. `undoSwitch` = open the remembered record again via the boot local path under a new `chooseSource()`. A reload with a forget still pending keeps the record (safer: the next boot starts from the file), so the toast close and `pagehide` both call `confirmForget`.
- **Reset**: `resetSettings()` deletes `recent-local` (CLAUDE.md: a new storage key goes into `resetSettings()`; it is not personal data).
- **Recent open**: `openRecent(id)` → `openFile(new File([blob], name, { lastModified }), handle)` (permission re-request on click for a handle; `needs-permission` otherwise).
- **Cross-tab** (0.4.201): `site-chosen` is posted only once the forget is confirmed.

## Risks / Trade-offs

- [Storage use] → cap by count and size; Blobs stored, not strings.
- [Pending forget lost on crash] → the file simply stays remembered (safe default).
