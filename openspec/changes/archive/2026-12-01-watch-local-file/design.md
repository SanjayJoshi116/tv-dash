## Context

`useTvDataSource` boots demo → remembered local file (`csvCache.ts` store `source`, key `local`, `{ name, size, openedAt, text }`) → site CSV; `openFile(file)` validates, parses (`parseCsvAsync`), publishes in place and remembers the text; `refresh()` and the visibility-driven `useRefreshOnVisible` apply only to `source.kind === 'site'`. `DataSourceButton` owns a hidden `<input type="file">` (also reached by `requestOpenFile()` from the 404 screen and used by "Open again"); `FileDropOverlay` handles drops. The File System Access API: `window.showOpenFilePicker()` → `FileSystemFileHandle`s (Chromium; not Firefox / Safari), `handle.getFile()`, `queryPermission` / `requestPermission({ mode: 'read' })` (request needs a user gesture), handles are structured-cloneable into IndexedDB.

## Goals / Non-Goals

**Goals:** feature-detected progressive enhancement — no behavior change elsewhere; every read goes through the existing `openFile` rules; never a permission prompt without a click.

**Non-Goals:** writing to the file; following dropped files (`DataTransferItem.getAsFileSystemHandle()` exists in Chromium, but drag-and-drop stays a copy for now); polling while the tab is visible.

## Decisions

- **Detection** — `const canFollow = typeof window.showOpenFilePicker === 'function'` (and not in an iframe without permission — a failed call falls back to the input). Types: local declarations in `src/types/fileSystemAccess.d.ts` for the few members used (no new dependency).
- **Opening** — `DataSourceButton`'s "Open CSV file…" (and `requestOpenFile`) call `pickWithHandle()` when `canFollow`: `showOpenFilePicker({ types: [{ description: 'CSV', accept: { 'text/csv': ['.csv'] } }], excludeAcceptAllOption: false })` → `handle` → `openFile(await handle.getFile(), handle)`. A user cancel (`AbortError`) does nothing; any other error falls back to the hidden input. `openFile(file, handle?)` stores `{ …, handle, lastModified: file.lastModified }` in the `source` entry; `DataSource` local gains `followed: boolean` and `needsPermission: boolean`.
- **Re-read on visible** — `useRefreshOnVisible` gets a sibling path in the provider: on visible, when `source.kind === 'local' && followed && !needsPermission`, `refreshLocal()`: `queryPermission({ mode: 'read' })` → `granted` → `file = await handle.getFile()`; `file.lastModified === entry.lastModified` → nothing (also no parse); else `openFile(file, handle)` (same validation / parse / publish / remember path; failure → `announceOpen` toast with the reason, data kept). No 30-second rule — a local `getFile()` is cheap and the modification time decides. Permission not granted → `needsPermission = true`.
- **Boot / reconnect** — at boot the remembered text is shown as today; if the entry has a handle, `queryPermission` decides `followed` (granted — rare without a fresh grant) or `needsPermission`. `reconnect()` (button `#data-source-reconnect` "Reconnect to <name>", only when `needsPermission`) → `requestPermission({ mode: 'read' })` inside the click → granted → `refreshLocal()`; denied → unchanged. A handle whose file was deleted / moved → `getFile()` throws `NotFoundError` → toast "Couldn't read <name>: it was moved or deleted", the copy stays, `followed` false (Open again remains).
- **Panel copy** — `#data-source-current` adds "Updates when the file changes" / "Copy — use Open again to update"; "Open again" stays for both.
- **e2e** — Playwright can't drive the native picker; an init script stubs `window.showOpenFilePicker` to return a fake handle (`getFile` returns a `File` the test can swap, `queryPermission` / `requestPermission` scripted). The real-picker path is covered by the fallback tests already in `data-source.spec.ts`.

## Risks / Trade-offs

- [Permission prompt fatigue on every visit] → never automatic; the copy works without it, and Reconnect is one click.
- [`lastModified` unchanged but contents changed (rare tools that preserve mtime)] → "Open again" still forces a read.
- [Structured-clone of handles fails in some contexts (e.g. a private window)] → the write returns `false`; the file still works for the visit (the existing `remembered: false` toast).
