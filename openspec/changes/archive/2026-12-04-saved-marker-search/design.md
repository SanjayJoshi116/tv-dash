## Decisions

- **Lookup by TMDB ID** against `CsvStore` rows (already loaded); a `season_ranges([1,2,3,5]) → "S1–S3, S5"` helper in the core (tested).
- **Refresh one row** in the `Treeview` after save instead of re-rendering the table.
