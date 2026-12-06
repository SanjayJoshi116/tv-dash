## Context

React Router matches case-insensitively and tolerates trailing slashes, so `/Stats/` renders Statistics; `normalizePath` exists for titles. The router is `createBrowserRouter(ROUTES, { basename: BASE_PATH })`; all app paths are basename-relative.

## Goals / Non-Goals

**Goals:** aliases from the table; canonical spelling on every page route; no extra history entries; sub-path safe.

**Non-Goals:** server-side redirects (static hosting has none; GitHub Pages' 404 fallback already boots the SPA); canonicalizing query parameter order (each page's codec already does that).

## Decisions

1. **Aliases = routes** generated from `PAGES` (`{ path: alias, loader: () => redirect(canonical + search) }`) — the data router's `redirect` from a loader replaces, runs before render (no flash of a 404) and keeps `basename`. Alternative — a `<Navigate replace>` element: renders once then navigates; fine too, but the loader is cleaner with data routers. Loaders on these alias routes only; page routes stay loader-free.
2. **Spelling:** a small component in the layout route (`CanonicalPath`) compares `location.pathname` with `canonical = matchPage(...)` rebuilt from the row path + params (lowercase static segments; params kept as written — a `:id` is digits anyway). If different → `navigate({ pathname: canonical, search, hash }, { replace: true, state })`. Runs in a layout effect, before paint, so the address bar changes without a visible frame. It uses `useNavigate` directly inside `src/routes/` (the lint fence allows `src/routes/`).
3. **Scroll / history interplay:** a replace that changes only the path spelling must not scroll to top or lose a pending POP restore — `useScrollRestoration` treats REPLACE with the same normalized path like a query-only replace (one-line change: compare `normalizePath` of both).
4. **Aliases must not shadow pages or each other** → a `pages.test.ts` check (no alias equals another row's path / alias, all lowercase, no params).

## Risks / Trade-offs

- [Loader-based redirect adds a loader to the router → `HydrateFallback` semantics] → only alias routes have loaders; initial load on an alias shows the target page's skeleton after redirect.
- [Infinite replace loop] → canonical is idempotent (`canonical(canonical(p)) === canonical(p)`), unit-tested.
