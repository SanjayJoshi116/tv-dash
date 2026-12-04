## Why

The v3 `api_key` travels as a URL query parameter (hence the `redact()` regex for exception text); a v4 read token goes in the `Authorization` header and never appears in URLs. 15 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- Accept `TMDB_READ_TOKEN` (v4, sent as `Authorization: Bearer …`) or `TMDB_API_KEY` (v3, as today); the token wins when both are set.
- Neither credential is ever printed, logged or shown in error text (redaction covers both).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-generator`

## Impact

- Generator core (`TmdbClient`, `redact`), `main()` / CLI key reading, tests, README.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "TMDB v4 bearer token"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.180 (`package.json` → the CLAUDE.md lock-file command)
