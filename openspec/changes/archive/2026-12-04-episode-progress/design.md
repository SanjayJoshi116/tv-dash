## Decisions

- **Separate optional column, not tokens inside `Seasons Watched`:** older app versions and the existing `numberList` parser keep working; `Seasons Watched` keeps meaning "fully watched".
- **Format `S<n>:<k>` or `S<n>:<k>/<total>`** (amended during apply: the app has no per-season episode counts, so "of N" needs the total in the value). `k ≥ 1` and `k < total` when the total is known; validated in both the generator and the parser.
- **Episode counts per season** come from TMDB season details the generator already fetches for runtime and are written as `/<total>`; when unknown (`S3:5`), the app shows "5 episodes" without "of N".

## Risks / Trade-offs

- [Contract change] → `FIELDNAMES` and `CSV_COLUMNS` change together (contract test).
