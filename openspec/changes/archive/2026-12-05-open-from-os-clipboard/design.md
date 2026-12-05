## Decisions

- **Manifest**: `file_handlers: [{ action: BASE_PATH, accept: { 'text/csv': ['.csv'] } }]` via the PWA plugin's manifest config (never a hardcoded `/`). Checked by `e2e:pwa` and the sub-path build.
- **Launch**: `launchSource` boot source registered in `BOOT_SOURCES` after the demo source and before the remembered file. `window.launchQueue?.setConsumer` is set in `main.tsx` before `start()`; the first launch's files are buffered for boot (`tryBoot` publishes via `openFile(file, handle)` and returns true); later launches (app already open) call `openFile` directly. Feature-detected, typed locally.
- **Paste**: `DataSourceButton` listens to `paste` on its panel (a DOM event on the element, not a key listener — `useHotkeys` stays for keys); text drop goes through the existing drop handler in `dataSourceEvents.ts` when the payload is `text/plain`. Text becomes `new File([text], 'Pasted CSV.csv', { type: 'text/csv' })` → `openFile` (so size limit, worker, remember, guard and diff all apply; no handle → not followed). Displayed name "Pasted CSV".
- **Source phases**: no new kind — a pasted source is `local` without a handle.

## Risks / Trade-offs

- [Paste of a huge clipboard] → the 20 MB file limit applies after the `File` is built (text already in memory; acceptable — clipboard text is already in memory).
- [Browsers without file handling] → manifest entry ignored; nothing else changes.
