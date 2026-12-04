## Context

`showFilters.ts` owns the codec (`FILTER_PARAMS`, `status` param), `DEFAULT_FILTERS.status = ''`, `sanitizeFilters` (drops a stale status), `applyFilters` (`s.status === filters.status`), `activeFilterCount`, `Scope`. Saved filters (`filters` setting) and presets store `Filters` objects. Settings are versioned (`MIGRATIONS`, `SETTINGS_VERSION` = 1, 0 → 1 identity).

## Goals / Non-Goals

**Goals:** pick several statuses; every old link, saved filter and preset keeps its meaning.
**Non-Goals:** an "all of" mode (a show has one status, so any-of is the only meaningful match); status exclusion.

## Decisions

- **Match = any of** (`statuses.includes(s.status)`); empty = no filter.
- **URL order = selection order**, like genres; duplicates dropped on parse.
- **Migration step 1 → 2** reshapes `filters` and every preset's `filters` (`status` string → `statuses` array, field removed). Parsers (`parseFilters`) also accept a stray `status` string defensively (a tab on the old version writing after migration) — the cross-tab case the migration guard already covers is reused.
- **`activeFilterCount`**: statuses count as one filter (like genres), chips are per value.
- **`showsLink({ status })`** stays singular in its input (one-click links) and writes one `status=` param.
- **Boot script:** `settings.ts` stays import-free; the migration is plain object code.

## Risks / Trade-offs

- [Older app version in another tab reads v2 settings] → existing behavior: newer version stored → old tab ignores unknown fields; its `status` reads as default. Acceptable, as with earlier migrations.
- [Statistics scope chips / summary text] → updated with the same chip helper.
