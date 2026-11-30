## Context

`parseSeriesCsv.ts` reads columns by literal names (`'TV ID'`, `'Name'`, …), splits list columns on `,`, normalizes unknowns to `null`; `series-search.py`'s `FIELDNAMES` is the column contract and writes unknowns as `''`. Shows has the full `filtered` list (before pagination); Statistics has the scoped subset and memoized derive results inside `ChartsSection` / `StatsBar`.

## Goals / Non-Goals

**Goals:** lossless round trip through the app's own parser; one column table; safe CSV.

**Non-Goals:** print layout (no-CSS rule); XLSX; exporting the personal overlay (doesn't exist yet); importing files in the UI (Context idea).

## Decisions

- **`CSV_COLUMNS`**: `{ header: 'Vote Average', field: 'voteAverage', kind: 'number' | 'optNumber' | 'string' | 'optString' | 'list' | 'numberList' }[]` exported from `parseSeriesCsv.ts`; the parser's row mapping keeps its current normalization functions but reads headers from the table (rename in one place). Column order = `series-search.py`'s `FIELDNAMES` order; a unit test pins the header array (the Python test pins `FIELDNAMES`) and CLAUDE.md notes the two must match.
- **Serialize:** `null` → `''`; lists joined `', '` (parser trims); `seasonsWatched` joined `', '`; numbers via `String(n)` (no locale formatting). `Papa.unparse({ fields, data }, { quotes: false, newline: '\r\n' })` handles quoting of commas / quotes / newlines (Overview). `safeCell` applied to string cells only (numbers are exempt — a negative number is legitimate; our numbers are non-negative anyway).
- **BOM:** prepend `﻿` so Excel opens UTF-8 correctly. Papa strips a leading BOM; a parse test with a BOM pins it (the generator already reads `utf-8-sig`).
- **Round trip of guarded cells:** the parser strips a leading `'` when the next character is one of `= + - @ \t \r` (exactly what `safeCell` adds), so exported names read back unchanged. Tested both directions.
- **Stats JSON:** `{ exportedAt, scope, summary: { shows, hours, episodes, avgRating, completion }, charts: { genres, statuses, ratings, byYear, … } }` built by `statsExport(data, scope)` calling the same derive helpers (not reading component memos) — pure, tested; `JSON.stringify(…, null, 2)`.
- **Download:** `downloadBlob` creates `URL.createObjectURL(new Blob([text], { type }))`, a temporary `<a download>` clicked programmatically, `revokeObjectURL` in a `setTimeout(0)`. The `href` is a `blob:` URL created by us — not built from CSV text (rule holds).
- **UI:** Shows — `Button icon={<DownloadOutlined />}` "Export CSV" in the FilterBar result-count row (disabled when 0 results); Statistics — "Export JSON" next to the scope summary.
- **Local date:** `exportFileName` formats with local `getFullYear/Month/Date` (the user's day), unlike CSV dates which are UTC.

## Risks / Trade-offs

- [A genuine title starting with `'=` would lose its apostrophe on parse] → vanishingly rare; documented in CLAUDE.md's CSV parsing section.
- [Large Overview text] → Papa quotes correctly; round-trip test includes newlines and quotes.
