## Why

`publish` in `tvDataStore.ts` takes the raw `CsvInput` only to ask `typeof input === 'string'` twice: `csvSize(input)` for the load measure, and the saved-copy write (only the site's text is saved), though `origin === 'network'` already implies a string. The type checks are redundant and make `publish` know about two jobs it doesn't own. Fourth of six sequential changes from `IDEAS.md` → Hooks; covers P3 "`publish` without input-type checks". Builds on `store-when-idle` (the saved-copy write stays tracked).

## What Changes

- Load timing carries the input size: each caller puts `bytes` in the timing it hands `publish` — the resource's `onLoaded` `text.length`, `apply` `csvSize(input)` (it already holds the input), `openFile` `file.size`. `recordLoad` gets it from the timing.
- The saved-copy write / confirmation moves out of `publish` into one `saveSiteCopy(text, parsed, validators, at)` called from the resource's `onLoaded` (the only place the site's text arrives).
- `publish(parsed, origin, at, timing)` — no `input` or `validators` parameter, no `typeof`; `timing` is required (every caller has one). `apply` loses its `validators` parameter (only the site copy uses them).
- No user-visible behavior changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/data/tvDataStore.ts` only (`publish`, `saveSiteCopy`, `apply`, `openFile`, `onLoaded`). `parseCsvAsync` and the CSV resource are untouched.
- Tests: a store test asserting the recorded measure's `bytes` for a local file and for a 304; saved-copy write tests unchanged (304 → confirmation only, new text → write).
- Docs: `Claude_History.md` (Data store: publish; load timing), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.99.
