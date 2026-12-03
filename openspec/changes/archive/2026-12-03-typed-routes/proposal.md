## Why

Paths are typed as `string`: `navigate('/show/1')`, `navigate('/stat')` or `` `/shows/${count}` `` compile and only fail at runtime (404 page). ~14 files call `navigate` and ~8 build `/shows/<id>` by hand. 5 of 13 changes for `IDEAS.md` → Types; covers P3 "Template-literal route types". After `branded-tv-id`, so a show path needs a `TvId`.

## What Changes

- `AppPath` type in `src/routes/paths.ts` (new): `'/' | '/shows' | '/stats' | ShowPath | ShowsQueryPath | StatsQueryPath`, where `ShowPath = `/shows/${TvId}`` and the query forms are what `showsLink()` / `drillTo()` return (`` `/shows?${string}` ``, `` `/stats?${string}` ``).
- `showPath(id: TvId): ShowPath` — the one builder for a show URL (used by `ShowLink`, `ShowTable`, `QuickSwitcher`, `WatchOrderNav`, `WatchPicker`, `ShowsPage`, `StatsBar`, Show Detail similar shows).
- `useGo()` hook → `go(path: AppPath | -1)`, wrapping `useNavigate`; `showsLink` / `drillTo` return the typed forms.
- Static page paths derive from the `PAGES` table (`PagePath = (typeof PAGES)[number]['path']`), so a new page row extends `AppPath`.
- Lint fence: `useNavigate` outside `useGo` / router internals → "use useGo()"; a template literal starting `` `/shows/ `` outside `showPath` → "use showPath()".
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `src/routes/paths.ts` (+ type test lines in `type-level-tests` later), `routes/pages.ts` (`as const` paths), `utils/showsLink.ts`, Statistics `drillTo`, ~14 `navigate` callers, ~8 `/shows/${id}` builders, `eslint.config.js`.
- `<Link to>` (react-router) stays `To`-typed; callers pass `showPath(...)` so the builder still gives the guarantee.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P3 "Template-literal route types"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.152 (`package.json` → `npx -y npm@10 install`)
