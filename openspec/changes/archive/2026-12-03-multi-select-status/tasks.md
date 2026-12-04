## 1. Model and codec

- [x] 1.1 `types/filters.ts` `statuses: readonly string[]`; `DEFAULT_FILTERS`, `parseFilters` (accepts stray legacy `status`), `activeFilterCount`, `Scope`
- [x] 1.2 URL codec: repeated `status` (selection order, dedup); `showsLink({ status })` writes one; tests (multi, legacy single, stale one-of-several)
- [x] 1.3 `sanitizeFilters` drops stale statuses individually; `applyFilters` any-of; tests

## 2. Settings migration

- [x] 2.1 `settings.ts` `MIGRATIONS` step 1 → 2 (`filters` + every preset's filters); `SETTINGS_VERSION` 2; migration tests (empty, single, missing, presets)
- [x] 2.2 Boot script still builds (import-free check)

## 3. UI

- [x] 3.1 FilterBar status `Select mode="multiple"` (`id` / `name` kept); chips per status; Statistics scope chips
- [x] 3.2 Export / summary text naming the filter
- [x] 3.3 e2e: two statuses, legacy `?status=` link, legacy saved view (`shows.spec` / `filter-presets.spec`)

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, targeted e2e
- [x] 4.2 README / `features.txt` filter description, `Claude_History.md` (settings v2), `IDEAS.md` (remove Types P2 "Multi-select status"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.154 (`package.json` → `npx -y npm@10 install`)
