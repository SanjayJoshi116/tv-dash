## Why

`tvDataStore.ts` decides "is this async result still wanted?" five different ways: `active`, `generation` (source choices), `openSeq` (newer opens), `fields.source !== src` (`refreshLocal` / `reconnect`) and, until `test-data-store-directly`, `run` — on top of the CSV resource's own controllers. Every new async path has to pick the right combination, and the 0.4.86 code review found two that didn't. Relatedly, `openFile`'s result marks "overtaken" as a third `ok: false` member told apart with `'superseded' in res`; a caller that only checks `!res.ok` prints "Couldn't use x: undefined". Third of seven sequential changes from `IDEAS.md` → Hooks; covers P2 "One staleness idiom in the store" and P1 "A real discriminant on `OpenFileResult`" (both are about how overtaken work is represented). Builds on `test-data-store-directly` (no `run`, direct store tests).

## What Changes

- One staleness idiom: an **epoch** `AbortController` per source choice. Opening a file, "Use the site's data" and `dispose()` abort the current epoch and start a new one; every async step (boot, saved-copy apply, site start, open, re-read, reconnect, remembered-file write) captures its epoch's signal and checks `signal.aborted` after each await. A file open also gets a child controller that the next open aborts (newer open wins), replacing `openSeq`.
- `OpenFileResult` becomes `{ status: 'opened'; name; shows; remembered } | { status: 'failed'; name; reason } | { status: 'superseded'; name }`; `announceOpen`, `DataSourceButton`'s refresh announcement, `FileDropOverlay` and `refreshLocal` switch on `status` exhaustively (a `never` check).
- No user-visible behavior changes (`skip_specs`) — the existing overtaken-open, switch-back and write-order tests stay as they are, plus tests for the two paths the review found.

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/data/tvDataStore.ts` (`active` / `generation` / `openSeq` / source-identity checks → epoch signals), `src/context/useTvDataContext.ts` (`OpenFileResult`), `src/utils/dataSourceEvents.ts`, `src/components/DataSourceButton.tsx`, `src/components/FileDropOverlay.tsx`.
- Tests: `src/data/tvDataStore*.test.ts` (result shape; an open overtaken by a `reconnect`-triggered re-read; a boot overtaken by a file open while the saved copy parses), `dataSourceEvents.test.ts`.
- Docs: `Claude_History.md` + `CLAUDE.md` if a rule changed (Data sources: superseded result, staleness), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.91.
