## Why

Seven distributions in `derive.ts` (`genreDistribution`, `statusDistribution`, `networkDistribution`, `languageDistribution`, `ageRatingDistribution`, `topActors`, `topCreators`) repeat "null-proto count map → entries → sort desc → slice", and none breaks ties, so equal counts follow CSV row order and chart order shifts when rows move. Also: `showsByYear` tests truthiness (`if (s.firstAirYear)`), and `|| 0` guards on `episodesWatched` / `totalEpisodes` are dead (the parser defaults to 0). Sixth of 16 changes for `IDEAS.md` → Utils; covers P1 "`countBy` helper" and P2 "Convention nits".

## What Changes

- `countBy(data, keys: (s) => string | null | readonly string[], n?)` → `NameValue[]`, sorted count desc, then name (`localeCompare`), sliced to `n`. A show counts once per distinct key.
- The seven functions become one-liners over it (`topActors` / `topCreators` map to `NameCount`; `languageDistribution` maps codes to names after counting).
- `showsByYear` uses `!= null`; dead `|| 0` guards removed (`totalEpisodesWatched`, `completionRate`, `completionByGenre`).
- Equal-count chart bars / slices are now in name order — the only behavior change (`skip_specs`: no spec states chart tie order).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/derive.ts` (+ test). Chart / Dashboard consumers unchanged.
- `CLAUDE.md` Shared helpers: "counts go through `countBy`".
- Docs: `Claude_History.md` (derive.ts), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.109.
