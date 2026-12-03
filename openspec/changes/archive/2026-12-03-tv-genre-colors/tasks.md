## 1. Types and table

- [x] 1.1 `types/series.ts`: `KNOWN_GENRES` (16 TV genres) + `TvGenre`; `TvSeries.genres: (TvGenre | (string & {}))[]`
- [x] 1.2 `constants/colors.ts`: replace `GENRE_COLORS` with the design's table, `satisfies Record<TvGenre, string>`; keep `genreTagColor` signature and `lookup()` fallback
- [x] 1.3 Fix any type fallout (fixtures building `genres`)

## 2. Tests

- [x] 2.1 `colors.test.ts`: every `KNOWN_GENRES` entry has a non-`default` color; the 9 common genres have pairwise distinct colors; none of them is `STATUSES['Returning Series'].tag` or `STATUSES.Canceled.tag`; unknown / `constructor` → `default`

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `Claude_History.md` (§ Shared Constants: genre table + mapping rationale), `IDEAS.md` (remove Constants P1 "`GENRE_COLORS` follows TMDB's TV genre list"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.135 (`package.json` → `npx -y npm@10 install`)
