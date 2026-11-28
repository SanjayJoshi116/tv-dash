## Why

Show Detail ends at the keyword tags — after reading about a show there's nowhere obvious to go next. The library already holds what's needed to suggest related shows (genres, keywords, creators, networks), so a "More like this" row turns a dead end into browsing, entirely from local data. `IDEAS.md` → Pages P2 ("More like this").

## What Changes

- Show Detail gets a "More like this" section at the bottom: up to 6 other shows from the library ranked by similarity, each with poster thumbnail, name and rating, opening that show's detail page (same click / keyboard / prefetch behavior as other show cards).
- Similarity: overlap of genres and keywords, plus a bonus for a shared creator or network. Shows with no overlap are never suggested; the section is hidden when nothing qualifies.
- Deterministic: ties broken by rating (unknown last), then by watch order (most recent first).

## Capabilities

### New Capabilities
- `similar-shows`: which shows are suggested on Show Detail, ranking rules, and when the section is hidden.

### Modified Capabilities
<!-- none: opening a suggestion is a show-to-show navigation already covered by `navigation-feedback` -->

## Impact

- `src/utils/derive.ts`: `similarShows(target, data, n)` (pure, unit-tested with fixtures).
- `src/pages/ShowDetailPage.tsx` (memoized per show + data), reusing `PosterThumb` and `showLinkProps` (from `single-route-table`; if not shipped, `activateOnKey` + `prefetchShowDetail`).
- No new dependencies. Performance: one pass over ≤ a few hundred rows per show change.
- Docs: `CLAUDE.md` (derive list, Tests, Poster fallback list), `IDEAS.md`, `CHANGELOG.md`, `features.txt`.
