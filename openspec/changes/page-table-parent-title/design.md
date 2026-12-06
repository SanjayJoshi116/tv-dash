## Context

`PAGES` (`src/routes/pages.ts`) already derives `PageKey`, the loaders, the router's page routes, nav items and nav titles. What it doesn't know: which page is a child of which, and how to title a page without `nav`. `pageTitleFor` (`utils/pageTitle.ts`) gets `navItems` and a `showId` from `AppLayout`'s `useMatch('/shows/:id')`.

## Goals / Non-Goals

**Goals:** every page-relation read comes from the table; one function maps a pathname to its row; same titles and selection as today.

**Non-Goals:** breadcrumbs (the field makes them possible, none is added); a second level of nesting.

## Decisions

1. **`title: string | ((m: TitleInput) => string)`**, `TitleInput = { params, data, loading }`. A string for nav pages (defaults to `nav.label` when omitted, so existing rows don't repeat themselves). Show Detail's function holds today's special case. Alternative — keep the special case in `pageTitleFor`: rejected, it is the thing this change removes.
2. **`matchPage(pathname): { row, params } | null`** in `src/routes/matchPage.ts`, built on React Router's `matchPath` over `PAGES` in table order (exact rows first by construction: `/shows` before `/shows/:id`). `AppLayout` calls it once and passes the result to `pageTitleFor` and the selection; components that need only Show Detail keep `useMatch(pathOf('showDetail'))` where `pathOf` reads the row. Alternative — `useMatches()` from the data router: rejected, it reports the matched route objects, not table rows, and the pathless layout routes complicate it.
3. **`parent?: PageKey`** typed against the table (`satisfies` keeps the literal). `navKeyFor(row)` = the row's own `nav` path, else its parent's. Back fallback = `go(pathOf(row.parent))`, typed `PagePath`.
4. `pageTitleFor` keeps its signature shape for the header + tab (`{ match, data, loading }`); `normalizePath` stays where it is (lowercased lookup — `canonical-urls` relies on it).

## Risks / Trade-offs

- [`pages.ts` imports a helper from `utils/derive`] → it is already in the main bundle (AppLayout titles); the lint fence on `pages.ts` (no JSX) is unaffected.
- [Title function sees partial data] → it gets `loading = loading || partial`, as `AppLayout` passes today (0.4.209).
