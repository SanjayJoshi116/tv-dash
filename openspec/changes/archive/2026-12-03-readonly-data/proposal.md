## Why

`TvSeries` fields and the store's `data` array are mutable. Every sort today runs on a copy, but one future `data.sort(…)` in a page would reorder the shared array — breaking "last row = most recent" everywhere — and silently stale `getTvIndex`'s WeakMap cache, which assumes arrays never change. 2 of 13 changes for `IDEAS.md` → Types; covers P1 "Read-only data".

## What Changes

- `TvSeries` becomes a read-only shape: `readonly` on every field, list fields `readonly string[]` / `readonly number[]`.
- The data the store publishes, and every function taking it (`derive.ts`, `showFilters.ts`, `insights.ts`, `tvIndex.ts`, charts, components' props), take `readonly TvSeries[]`. A `TvData = readonly TvSeries[]` alias in `types/series.ts`.
- `Filters` list fields (`genres`, `languages`, `networks`) become `readonly string[]`.
- The parser builds mutable rows internally and returns them as read-only (no copying, no `Object.freeze` at runtime).
- Mutation of shared data is now a compile error; no behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/types/series.ts`, `src/types/filters.ts`, ~36 files that name `TvSeries[]` (utils, data store, components, pages) + tests / fixtures that build rows.
- `CLAUDE.md` Lookups rule: "Never mutate a data array" becomes compiler-enforced (wording: data is `TvData`).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P1 "Read-only data"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.149 (`package.json` → `npx -y npm@10 install`)
