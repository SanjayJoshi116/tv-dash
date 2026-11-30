## Why

Both dead ends — the 404 page and "Show not found" — offer only "Back to Dashboard". Common causes are guessable: a typo'd page path (`/stat`, `/show`), or a hand-typed / shared readable show URL like `/shows/breaking-bad` (Show Detail only accepts numeric IDs). The page can suggest the intended destination and offer search instead of a reset to the start. `IDEAS.md` → Pages P3 ("Smarter 404").

## What Changes

- 404 page: "Did you mean Statistics?" when the path is close to a page path, plus a search field that opens Shows with that search.
- Show not found: when the ID part isn't a number, up to 3 shows whose names best match it (`/shows/breaking-bad` → "Breaking Bad"), each opening that show; a search field pre-filled with the text; when it is a number that no show has, a link to Shows.
- The unknown URL text is only ever shown as plain text; titles stay "Page not found" / "Show not found".

## Capabilities

### New Capabilities
- `not-found-recovery`: suggestions and search on the 404 and Show-not-found screens.

### Modified Capabilities
<!-- none: page-titles unchanged -->

## Impact

- `src/utils/fuzzy.ts`: `normalizeForMatch`, `similarity(a, b)` (bigram Dice), `bestShowMatches(text, data, n)`, `closestPath(path, paths)` — pure, tested.
- `src/pages/NotFoundPage.tsx`, `src/pages/ShowDetailPage.tsx` (not-found `Empty` block), shared small `SearchShowsForm` (`id="notfound-search"`).
- Docs: `CLAUDE.md` (Routing: not-found suggestions; form fields; Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`.
