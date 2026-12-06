## Context

Shows: `filtersFromParams` / `filtersToParams` / `parsePage` / `parsePageSize` / `withShowParams` in `utils/showFilters.ts`; `showsLink()` builds `ShowsTo`. Statistics: `TAB_PARAM`, `isChartTab`, `scopeFromParams` / `scopeToParams`, canonical replace in an effect (`StatisticsPage.tsx`). `drillTo` returns `AppTo`.

## Goals / Non-Goals

**Goals:** typed links to any page state; one canonical writer per page; no change in URLs produced today (byte-for-byte, so saved links and e2e stay valid).

**Non-Goals:** a router-level search validation (React Router has none in data mode without loaders); moving the codecs' parsing rules.

## Decisions

1. **Codecs live in `src/routes/search.ts`, not in `PAGES`** (a `search` key on the row referencing them). `pages.ts` must stay cheap and import-light; the Shows codec pulls `showFilters.ts`, which is main-bundle already (FilterBar, links) — acceptable, but keeping it out of the table file keeps `pages.ts` → skeletons/icons only. The registry is keyed by page: `SEARCH_CODECS = { shows: …, statistics: … } satisfies Partial<Record<PageKey, Codec<unknown>>>`.
2. **`pageLink<K extends keyof typeof SEARCH_CODECS>(page: K, state?: Partial<StateOf<K>>)`** fills defaults, writes, returns `{ pathname, search }` branded (`ShowsTo` / `StatsTo`), or the bare `PagePath` when the query is empty (today's `showsLink` returns `?` forms only when non-empty — keep its exact output; test against the current snapshots).
3. **Unknown params:** the codecs drop unknown keys on canonicalization *only where today's page does* (Statistics drops unknown tab; Shows keeps foreign params via `withShowParams`). No new dropping — that would be a behavior change.
4. **Brands:** `StatsTo = { pathname: '/stats'; search: `?${string}` } & { readonly __route: 'stats' }`; `ShowsTo` gets the same brand. `showsLink` keeps its signature for callers.

## Risks / Trade-offs

- [Byte-level URL drift breaks bookmarks / e2e] → snapshot tests for `showsLink` inputs used across the app, run before and after.
- [Branding `ShowsTo` breaks places that build it by hand] → those are exactly what the lint fence wants gone; fix each (expected: none outside `showsLink`).
