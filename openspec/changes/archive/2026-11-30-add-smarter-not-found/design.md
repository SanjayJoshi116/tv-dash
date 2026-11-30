## Context

`*` → `NotFoundPage` (title "Page not found"); `/shows/:id` with no match → `ShowDetailPage`'s inline `Empty` (title "Show not found"); `findShow` accepts canonical positive integers only. Nav pages come from the page table (`single-route-table`). `showsLink({ q })` builds safe Shows links. Paths are basename-relative; `normalizePath` lowercases / strips trailing slashes.

## Goals / Non-Goals

**Goals:** cheap, dependency-free fuzzy matching; no false confidence (thresholds).

**Non-Goals:** server redirects; slug-based canonical show URLs (`/shows/1396-breaking-bad`) — possible later, would change `findShow`.

## Decisions

- **`normalizeForMatch(s)`**: decode URI component in `try`, lowercase, NFKD + strip diacritics, non-alphanumerics → single space, trim.
- **Show matching:** score = max(bigram Dice(query, name), 0.9 if name starts with query, 1 if equal); threshold 0.5; top 3; ties by watch recency. Alternative: Levenshtein — worse for multi-word titles of different length. O(n·len) for ~160 names, run once per not-found render (memoized).
- **Page suggestion:** `closestPath(path, NAV paths)` by Damerau-Levenshtein ≤ 2 on the first segment (`/stat` → `/stats`, `/show` → `/shows`); `/` excluded as a target (everything is "close" to it).
- **Search form:** antd `Input.Search` `id="notfound-search"` `name="q"`, `onSearch` → `navigate(showsLink({ q }))`; empty submit ignored.
- **Rendering:** all URL-derived text via React text nodes (`<Text>`), never `dangerouslySetInnerHTML` (existing rule).

## Risks / Trade-offs

- [Wrong suggestion] → shown as a question with several options, not a redirect.
- [Malformed percent-encoding in the path] → `decodeURIComponent` in `try`, fall back to the raw string.
