## Context

`PAGES` (`src/routes/pages.ts`) is the route table (`/`, `/shows`, `/shows/:id`, `/stats`). Paths are basename-relative (sub-path hosting is handled by the router basename). `showsLink({...})` builds `/shows?…`; Statistics' `drillTo(target, scope)` builds `/shows?…` too.

## Goals / Non-Goals

**Goals:** a mistyped or hand-built route fails to compile; one builder per dynamic route.
**Non-Goals:** typing query strings beyond the prefix (the codec owns them); replacing `<Link>` with a wrapper component.

## Decisions

- **Prefix-typed queries:** `` `/shows?${string}` `` — enough to stop `/show?` typos; the content is the codec's job.
- **`go` accepts `-1`** (Show Detail's Back) as a separate overload, not a path.
- **`PagePath` from `PAGES`:** `PAGES` gets `as const satisfies readonly PageDef[]`; the parameterised `/shows/:id` row is excluded from `PagePath` (`Exclude<…, `${string}:${string}`>`) and covered by `ShowPath`.
- **Lint fences** keep raw `useNavigate` to `useGo.ts` and route test helpers.

## Risks / Trade-offs

- [`as const` on `PAGES` ripples into `pageTitleFor` types] → typed by key already; small fixups.
- [The `/shows/:id` 404 page links] → use the same `go` / `showPath`; no exceptions needed.
