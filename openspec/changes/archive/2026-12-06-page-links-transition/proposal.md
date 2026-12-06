## Why

The `motion-preferences` "Page transitions" requirement (0.4.216, `page-transitions`) says moving to another page cross-fades, but five links still swap pages instantly (BUG_BACKLOG, 0.4.216). Three of them open a show as a raw `<Link>`, against the CLAUDE.md rule that every element opening a show is a `<ShowLink>`. The 2026-12-06 feasibility pass narrowed the IDEAS entry ("One link component for page transitions") to fixing these links where they are, without a new link component.

## What Changes

- ShowTable's name link, Show Detail's not-found "Did you mean" links and WatchOrderNav's neighbour links become `<ShowLink>`s: they cross-fade (and prefetch, as before); a link with a poster would morph it, these have none
- `ShowLink` gets an opt-out of its plain look (`plain={false}`), so the table and the "Did you mean" list keep the theme's link color and underline
- StatCard's link (Dashboard → Shows) and NotFoundPage's "Did you mean <page>" link cross-fade unless reduced motion (`viewTransition={!reducedMotion}`, as FilterLink)
- A plain mouse click on a quick-switcher page row navigates through `useGo` (as Enter already does), so a row for the current page (`/stats?tab=…` on `/stats`) stays instant and another page cross-fades; the row keeps its real `<Link>` for new tab / copy link
- Not changed: no general `<AppLink>` (each link kind's answer is fixed; a per-link check would need `useLocation()` in every `ShowLink`)

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
_(none — the links are brought in line with the existing "Page transitions" requirement, still a delta of the unarchived `page-transitions` change; `skip_specs: true`)_

## Impact

- `src/components/ShowLink.tsx` (`plain` prop), `ShowTable.tsx`, `StatCard.tsx`, `QuickSwitcher.tsx`, `src/pages/ShowDetailPage.tsx`, `NotFoundPage.tsx`, `showDetail/WatchOrderNav.tsx`
- Tests: `ShowLink` / `QuickSwitcher` unit tests; e2e `reduced-motion.spec.ts` "page transitions" (fixture `countViewTransitions` / `viewTransitions`)
- Docs: BUG_BACKLOG entry closed, IDEAS `src/routes/` P2 removed (section closes); version 0.4.220
- No dependency, data or URL change
