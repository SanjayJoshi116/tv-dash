## Why

`/statistics` is a 404 (the not-found page only suggests `/stats`), and `/Stats/` renders Statistics but keeps its odd spelling in the address bar (only the title normalizes it). Shared and bookmarked URLs come out in several spellings for the same page.

## What Changes

- `PAGES` rows gain `aliases` (Statistics: `/statistics`, `/stat`; Shows: `/show`). An alias redirects to the page, replacing the history entry and keeping the query string.
- A path that matches a page only after normalizing (letter case, trailing slashes) is replaced by its canonical spelling (lowercase, no trailing slash) — Show Detail included (`/Shows/12/` → `/shows/12`). Query and hash are kept.
- The not-found suggestion and the quick switcher are unaffected; a typo that is not an alias still lands on the 404 page with its suggestion.
- Works at the domain root and under the sub-path.

## Capabilities

### New Capabilities
- `canonical-urls`: page aliases and one canonical spelling per page URL.

### Modified Capabilities
_(none)_

## Impact

- `src/routes/pages.ts` (`aliases`), `src/App.tsx` (alias routes → a `Navigate replace` element or a `loader` redirect), new `src/routes/CanonicalPath.tsx` (a layout-level effect: normalized ≠ actual → `go(canonical, { replace: true })`), `useGo` gets an untyped-safe internal path for the canonical replace (still `AppTo` via `matchPage`).
- e2e `not-found` + a new case in `shell` (alias and spelling). Version 0.4.214.
