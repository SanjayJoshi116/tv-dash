## Why

Show Detail's numbers lack a reference point: "Popularity 123.4" means nothing to a viewer, and a 7.9 rating or 40h of watch time only means something relative to the rest of the library. Separately, there's no way to reach the show's TMDB page for details the CSV doesn't hold (cast photos, episode list, where to stream). `IDEAS.md` → Pages P2 ("Context instead of raw numbers", "External TMDB link").

## What Changes

- Show Detail shows library-relative context: rating rank ("#5 of 152 rated · top 4%"), watch-time rank ("#3 most watched"), and popularity rank replacing the raw popularity value (raw value kept as hover text). Ranks are computed over shows where the value is known; unknown values show `–` and no rank.
- A short highlight line under the title when a show is in the library's top 10% by rating or watch time ("Top 10% rated in your library").
- "Open on TMDB" button linking to the show's TMDB page in a new tab.

## Capabilities

### New Capabilities
- `library-context`: library-relative ranks and highlights on Show Detail, and the external TMDB link with its URL-safety constraint.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/derive.ts`: `libraryRank(data, series, pick)` → `{ rank, of, percentile } | null` (ties share a rank).
- `src/pages/ShowDetailPage.tsx` (Show Details card rows, highlight line, TMDB button).
- `CLAUDE.md` "CSV-derived text is untrusted-ish": documented exception for the TMDB URL (fixed origin + validated positive-integer `tvId`; never a string field).
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`.
