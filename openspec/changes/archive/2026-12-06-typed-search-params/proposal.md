## Why

Typed routes stop at the path: `ShowsTo` is `{ pathname: '/shows', search: `?${string}` }`, and Statistics' scope + tab codec lives inside `StatisticsPage`. A link to a Statistics tab from elsewhere (the quick switcher's "Statistics › Genres", Dashboard cards) would have to hand-build a query string — exactly what typed routes were meant to stop.

## What Changes

- A `search` codec per `PAGES` row that has URL state: Shows (the existing `showFilters.ts` codec: filters, page, size, view) and Statistics (scope + `tab`). A codec = `{ parse(params) → state, write(state) → URLSearchParams }`, with defaults omitted and keys in one canonical order.
- `pageLink(page, state?)` returns an `AppTo` for any page with a codec (`pageLink('statistics', { tab: 'ratings' })`); `showsLink` becomes a thin wrapper over it (same output).
- `AppTo` gains `StatsTo` (`{ pathname: '/stats', search }`), branded like `ShowPath`: only `pageLink` makes one.
- `StatisticsPage` reads and canonicalizes its URL through the codec; behavior unchanged.

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
_(none — refactor: `shows-url-state` and `stats-navigation` behave as today; the new links are used by `quick-switcher-commands`)_

## Impact

- New `src/routes/search.ts` (codecs registry + `pageLink`), `src/routes/paths.ts` (`StatsTo`), `utils/showsLink.ts`, `utils/statsNav.ts` (`drillTo`), `StatisticsPage.tsx`, `ShowsPage.tsx` (codec read).
- `types/types.test.ts`: a hand-built `{ pathname: '/stats', search: '?tab=x' }` must not compile.
- Version 0.4.212.
