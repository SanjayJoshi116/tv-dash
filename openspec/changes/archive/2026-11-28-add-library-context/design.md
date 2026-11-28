## Context

Show Detail's "Show Details" card lists `Popularity` as `toFixed(1)`; `voteAverage` and `totalRuntimeWatched` appear in the hero / stat tiles. Nullable numbers: `voteAverage` (`null` = unknown), `popularity` and `totalRuntimeWatched` are plain numbers (0 possible). `tvId` is a parsed positive integer (`parseSeriesCsv` rejects anything else; `findShow` matches canonical ids only).

## Goals / Non-Goals

**Goals:** one pure rank helper reused by all three metrics; competition ranking ("1, 1, 3"); safe external link.

**Non-Goals:** ranks on Shows cards; percentile charts; other external links (IMDb needs an id the CSV doesn't hold).

## Decisions

- **`libraryRank(data, series, pick: (s) => number | null)`**: values = `data.map(pick)` minus nulls; `null` if the series' own value is null; `rank = 1 + count(v > own)` (standard competition ranking, ties share), `of = values.length`, `topPercent = Math.ceil(rank / of * 100)`. For watch time / popularity, treat `0` as known (a 0-minute show is genuinely last). O(n) per metric, memoized on `[data, series]`.
- **Highlight:** shown when `of >= 10 && rank <= Math.ceil(of * 0.1)`; rating wins if both qualify (one line, avoids clutter). Theme `star` color for the icon (already contract-tested ≥ 3:1).
- **Display:** Descriptions rows "Rating rank" / "Watch-time rank" / "Popularity" → "#12 of 159" with `title={popularity.toFixed(1)}`. `StatCard` tiles unchanged (width budget).
- **TMDB link:** `<Button href={`https://www.themoviedb.org/tv/${series.tvId}`} target="_blank" rel="noopener noreferrer" icon={<ExportOutlined />}>`. `tvId` is a `number`; the template literal never sees a string field. Comment at the call site + CLAUDE.md exception, mirroring the `showsLink` exception. Placement: hero action row next to the watch-order controls / under the tagline.

## Risks / Trade-offs

- [TMDB URL format changes] → it has been stable for years; the link is a convenience, a 404 harms nothing.
- [Offline] → link opens nothing useful offline; no special handling (browser shows its own offline page).
- [Rank on a filtered/scoped library expected] → ranks are always whole-library; stated in the label ("in your library").
