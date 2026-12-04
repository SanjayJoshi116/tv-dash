## Why

Several guarantees exist only as "it compiled": `NumericSortKey` rejects a string field, `status` accepts any string but autocompletes known ones, `STATUSES` covers every `KnownStatus`, `SORT_LABELS` covers every `SortKey`. The earlier Types changes add more (`TvData` read-only, `TvId` / `IsoDate` brands, `AppPath`, `Bucket`, `ThemeName` ↔ `THEME_DEFS`). A refactor could weaken any of them silently. 13 of 13 changes for `IDEAS.md` → Types; covers P2 "Type-level tests". Last on purpose, so it pins the guarantees the other 12 add.

## What Changes

- `src/types/types.test.ts`: Vitest `expectTypeOf` assertions plus `// @ts-expect-error` lines for what must not compile. Checked by `tsc -b` (already in `npm run build` and CI); the file's runtime body is a trivial `it` so Vitest lists it.
- Covered: `NumericSortKey` (string field rejected), `TvSeries['status']` (any string assignable; `KnownStatus` members preserved), `STATUSES` exhaustive over `KnownStatus`, sort options over `SortKey` and genre colors over `TvGenre` (`SORT_LABELS` / `GENRE_COLORS` are module-private, so asserted through their exported readers, e.g. `SORT_OPTIONS[number]['value']`), `TvData` (no `push` / `sort`, field assignment rejected), `TvId` / `IsoDate` (plain number / string rejected), `AppPath` (`'/show/1'` rejected, `showPath` output accepted), `Bucket` extras, `THEME_DEFS` keys = `ThemeName`, `PersonalEntry` optional fields reject `undefined`.
- No runtime change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `src/types/types.test.ts`; possibly `satisfies Record<Union, …>` added at a table that today isn't checked for exhaustiveness (each such addition noted).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P2 "Type-level tests"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.160 (`package.json` → `npx -y npm@10 install`) — the Types section is then closed.
