## Why

Show Detail's relation to Shows is spelled out in four places that don't read the page table: `AppLayout`'s `selectedKey` (`isShowDetail ? '/shows'`), the `useMatch('/shows/:id')` literal, `ShowDetailPage`'s Back fallback (`go('/shows')`, twice) and `pageTitleFor`'s special case for a show. A new child page would have to find all four. The other `src/routes/` changes (hotkeys, typed search params, the quick switcher) also need a title for every page, including Show Detail.

## What Changes

- `PAGES` rows gain `parent?: PageKey` (Show Detail: `'shows'`) and `title`: a string for fixed pages, or a function of the matched params, the data and the loading flag for Show Detail (show name / "Show Detail" while loading / "Show not found").
- Derived from the table: the selected sidebar / bottom-nav item (the page's own nav row, else its parent's), Show Detail's Back fallback (the parent's path), the match pattern (the row's `path`, no `'/shows/:id'` literal), and `pageTitleFor` (the matched row's `title`; no match = "Page not found").
- `pageTitleFor` takes the matched row instead of `navItems` + `showId`.
- No visible behavior change: titles, the selected item and Back behave as today.

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
_(none — refactor; `page-titles`, `navigation-feedback` behavior unchanged)_

## Impact

- `src/routes/pages.ts` (+ test), new `src/routes/matchPage.ts` (row for a pathname), `src/utils/pageTitle.ts` (+ test), `src/components/AppLayout.tsx`, `src/pages/ShowDetailPage.tsx`, every `useMatch('/shows/:id')` caller.
- `pages.ts` stays plain `.ts`; the title function imports `findShow` / `showName` (already main-bundle).
- Version 0.4.210.
