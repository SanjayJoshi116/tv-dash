## Why

`GENRE_COLORS` was written for TMDB's *movie* genres: 6 of its 12 entries (Action, Fantasy, Thriller, Romance, Horror, Adventure) never occur in TV data, while Crime (26 of 159 shows, 6th most common), Documentary, Family, Kids, War & Politics and Reality render as grey `default` tags. 2 of 13 changes for `IDEAS.md` → Constants; covers P1 "`GENRE_COLORS` follows TMDB's TV genre list".

## What Changes

- `KNOWN_GENRES` (TMDB's 16 TV genres) + `TvGenre` in `types/series.ts`; `TvSeries.genres` becomes `(TvGenre | (string & {}))[]` (autocomplete, any CSV value still accepted — same pattern as `status`).
- `GENRE_COLORS` in `constants/colors.ts` is replaced by a table keyed by the 16 TV genres, `satisfies Record<TvGenre, …>` (a genre added to the list without a color fails to compile), like `STATUSES`.
- Movie-only entries are dropped. Unknown genres keep the `'default'` fallback via `lookup()`.
- Colors chosen so no common genre shares a preset with a status tag (red / green), which also removes today's Action & Adventure ↔ Canceled red clash.

## Capabilities

### New Capabilities
- `genre-display`: how genre tags look (a distinct color per common TV genre, neutral fallback for unknown ones).

### Modified Capabilities
<!-- none -->

## Impact

- `src/types/series.ts`, `src/constants/colors.ts` (+ test). Call sites of `genreTagColor` unchanged.
- `series-search.py` untouched (it writes TMDB's names as-is).
- Docs: `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P1 "`GENRE_COLORS` follows TMDB's TV genre list"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.135 (`package.json` → `npx -y npm@10 install`)
