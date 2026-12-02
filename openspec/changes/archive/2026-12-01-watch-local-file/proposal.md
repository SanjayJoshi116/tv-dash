## Why

An opened local CSV (v0.4.70) is a copy: after adding rows with `series-search.py` (or editing in a spreadsheet) you have to open the Data panel and pick the same file again with "Open again". Chromium-based browsers can keep a handle to the file itself (File System Access API) and re-read it when you come back to the tab — the same "it just updates" behavior the site's CSV got in v0.4.68. Fourth of five sequential changes from `IDEAS.md` → Context; covers P3 "Watch the opened local file". Builds on `add-local-csv-source` (remembered file in IndexedDB) and `auto-refresh-csv` (refresh on tab return).

## What Changes

- Where the browser supports it, **Open CSV file…** keeps a link to the file on disk. Coming back to the tab re-reads the file when it changed since it was loaded (by its modification time), with the same rules as opening it: the page and URL stay, a file that's become unusable keeps the current data and says why.
- After a reload or a new visit the browser asks for permission again before the file can be read; until then the Data panel shows **Reconnect to <name>** (one click → the browser's permission prompt), and the remembered copy is shown meanwhile. Declining keeps the copy.
- The Data panel says whether the file is followed ("Updates when the file changes") or a copy ("Copy — use Open again to update").
- Other browsers (Firefox, Safari) and drag-and-drop keep today's behavior: a copy with "Open again".

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`: an opened file can be followed for changes where the browser allows it.

## Impact

- `src/hooks/useTvDataSource.ts` (`openHandle`, re-read on visible, reconnect), `src/utils/csvCache.ts` (the `source` entry stores an optional `FileSystemFileHandle` — structured-cloneable), `src/components/DataSourceButton.tsx` (picker via `showOpenFilePicker` when available, Reconnect button `#data-source-reconnect`, status line), `src/hooks/useRefreshOnVisible.ts` (or a sibling) for the local source, local type declarations for the few File System Access API members used (no new dependency).
- Tests: `useTvDataSource.test.ts` (fake handle: changed / unchanged / permission states / unreadable), `csvCache.test.ts`; e2e `data-source.spec.ts` (Chromium: `showOpenFilePicker` stubbed with a handle whose file changes; fallback path unchanged).
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.75.
