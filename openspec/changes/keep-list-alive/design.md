## Context

The router renders one page via `<Outlet>` in `AppLayout`. Pages read the location (`useSearchParams`) and canonicalize their URL in effects. `#app-content` is the scroll container; `useScrollRestoration` keeps positions per history key and restores on POP a frame after render.

## Goals / Non-Goals

**Goals:** instant, stateful Back from Show Detail to Shows / Dashboard; hidden page fully inert.

**Non-Goals:** keeping Statistics or any other page; multiple kept pages; persisting across reloads.

## Decisions

1. **Frozen location via a location context** inside `<Activity mode={visible ? 'visible' : 'hidden'}>`: `UNSAFE_LocationContext.Provider` with the kept location gives the page its own `?…` while the real URL is `/shows/12` — without it, a hidden-then-visible Shows would see Show Detail's URL and canonicalize it away. (Not a descendant `<Routes location>`: React Router warns about descendant `<Routes>` under the pathless layout route; the page is picked from the table.) The kept tree renders the loaded page module (`loadedPage`, cached by every loader) or, if not loaded yet, `React.lazy` with the page's skeleton, inside `KeptPageBoundary` (the in-layout page error).
2. **A keepAlive page always renders through the kept tree** (0.4.218 — first the outlet's tree was swapped for a fresh kept copy on the first open, losing non-URL state): `kept` is set as soon as the location is a `keepAlive` page, and the router `<Outlet>` renders only while the kept page isn't the visible one, so the page never mounts twice. A `visit` key (the entry the visit started at) keys the instance: Back, and the page's own navigations (filters, paging) while visible, keep the visit; arriving from another page (or a fresh visit from Show Detail) starts a new one.
3. **When to keep:** a `keepAlive` row (Dashboard, Shows — a table field: Dashboard isn't Show Detail's parent, so the parent relation alone can't express it) is kept from its first render; opening a child page (a row with `parent`) keeps it hidden. Cleared on any navigation to a page that is neither a child page nor a keepAlive page.
4. **Inert while hidden:** `<Activity hidden>` unmounts effects (so `useHotkeys`, `useDebouncedSave` timers, URL-writing effects stop) and keeps state; `useDebouncedSave` flushes on unmount — its effect cleanup runs on hide, so a pending save flushes, which is correct. The DOM is `display: none`.
5. **Scroll:** hidden content doesn't affect `#app-content`'s height. On Back (POP to the kept key) the existing restore runs a frame later, after the kept tree is visible — same code path, now without re-render. Test that the position is exact (grid window measured before restore).
6. **Fallback switch:** a module constant `KEEP_LIST_ALIVE = true`; if a regression shows up the app works without it (outlet only).

## Risks / Trade-offs

- [antd components that measure on mount (virtual grid window) measure 0 while hidden] → they don't re-mount on show; the grid listens to resize (ResizeObserver fires when display returns) — verified in e2e.
- [Memory] → one page tree; Shows' largest structure is the filtered array (shared with the store data). Heap snapshot task.
- [Two sources of the page's location confuse `useGo` relative links] → all app links are absolute `AppTo`; no relative links exist.
- [Tests rendering the full `App`] → not added (CLAUDE.md); a focused `AppLayout` router test + e2e.
