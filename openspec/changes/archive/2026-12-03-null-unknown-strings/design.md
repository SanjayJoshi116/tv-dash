## Context

`CSV_COLUMNS` kinds: `id`, `string`, `optString`, `seasons`, `optNumber`, `list`, `poster`, … `optString` already maps blank / `N/A` → `null` (`language`, `ageRating`). `checkRow` reads `firstAirDate` through `optStr` and emits a `bad-date` notice for an unreadable value. `formatDate` returns `'–'` for non-ISO input.

## Goals / Non-Goals

**Goals:** one unknown convention (`null`) for every optional field; dates typed as validated.
**Non-Goals:** changing `name` / `status` (always present strings; `status` may be `''` — it is a filter key, left as is); parsing dates into `Date` objects (string stays the storage; parsing is in `formatDate` / derive).

## Decisions

- **`'date'` kind** = `optString` + `isIsoDate` check; a non-blank invalid value becomes `null` and the existing `bad-date` notice (computed in `checkRow` from the raw cell) still reports it — notices stay "never a change" because the raw text is what's reported; the kept row's field is unknown, which is what consumers already showed.
  - Note: this *is* a value change for an invalid date (`'2020-13-01'` → `null` instead of passing through). It was invisible before (`formatDate` showed `'–'`), so behavior is unchanged; record it in `Claude_History.md`.
- **Brand via a parser-only constructor** `asIsoDate(s)` in `parseSeriesCsv.ts` (not exported from the app surface; fixtures get an `isoDate()` test helper in `series.fixture.ts`).
- **Exports:** `safeCell(null)` → `''` (already the null rule for numbers) so CSV round-trip stays byte-identical.
- **Consumers:** `grep -rnE "\.(posterUrl|tagline|overview|firstAirDate|lastEpisodeAirDate)( &&|\s*\?|\)\s*\?)" src` → rewrite to `!= null`.

## Risks / Trade-offs

- [Missed truthiness check on `''` → `null` is still falsy, so behavior holds] → low risk; type errors catch every place that passes the field to a `string` parameter.
- [Search index text] → `showSearchText` must skip `null` (otherwise "null" becomes searchable); covered by a unit test.
