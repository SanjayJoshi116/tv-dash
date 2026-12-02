## Why

`posterUrl` goes from the CSV to `<img src>` unchecked. A hand-edited or third-party CSV can point every card at a tracking pixel, an `http:` URL (mixed content) or a huge `data:` blob. Defense in depth for untrusted CSV text. Tenth of 16 changes for `IDEAS.md` → Utils; covers P2 "Poster URL allow-list". Builds on `soft-data-warnings` (notice level).

## What Changes

- The parser keeps a poster URL only when it is `https:` on `image.tmdb.org` (what `series-search.py` writes); anything else becomes `''` → the existing placeholder.
- Each dropped URL adds a notice warning (`unsafe-poster`, "poster URL not allowed — placeholder shown"), so the user sees why posters are missing.
- e2e `BROKEN_POSTER` moves to a routed `https://image.tmdb.org/…` URL so the broken-image path stays covered.

## Capabilities

### New Capabilities
- `poster-urls`: which poster image addresses from the data file are loaded.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/parseSeriesCsv.ts` (new `poster` column kind), `src/utils/posterUrl.ts` (`isAllowedPosterUrl`), `CsvWarningBanner.tsx` (reason label), `e2e/fixtures.ts` (`BROKEN_POSTER` + route).
- `CLAUDE.md` Security: poster URLs reach `<img src>` only through the parser's allow-list.
- Docs: `Claude_History.md` (CSV parsing / Security), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.113.
