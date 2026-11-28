## Why

Statistics is read-only and stateless: the active chart group resets to Overview on reload or Back, a specific group can't be linked, and a chart that reveals something ("why so many 2010s shows?") can't take the user to those shows. With Shows filters in the URL (genre, status, years, rating, language, network) every bar and slice can lead to its list. `IDEAS.md` → Pages P2 ("Statistics tab in the URL", "Chart drill-down").

## What Changes

- The Statistics chart group is in the URL (`/stats?tab=ratings`); reload / Back / shared links keep it; unknown values fall back to Overview.
- Clicking (or tapping) a chart element opens the matching Shows list: Top Genres and Completion by Genre bars → genre; Status slice → status; Language slice → language; Shows by First Air Year and Watch Time by Release Year bars → that year; Watch Time by Decade point → that decade's years; Rating Distribution bar → that rating band; Top Networks bar → network; Top Actors / Creators bar → search for that name; Top 10 by Watch Time bar and Rating vs Popularity dot → that show's detail page.
- Clickable chart elements show a pointer cursor and the tooltip says "Click to view shows". Charts with no matching filter (Age Rating, Seasons Watched Depth) stay non-clickable.
- Chart labels keep truncating long names for display, but drill-down uses the full name.
- Rating Distribution buckets use the displayed (one-decimal) rating so a bar's count equals its drill-down list.

## Capabilities

### New Capabilities
- `stats-navigation`: Statistics chart group in the URL, and chart drill-down targets.

### Modified Capabilities
<!-- none -->

## Impact

- `src/components/ChartsSection.tsx`: controlled `Tabs` (`activeKey` / `onTabChange` props), Recharts `onClick` on drillable series, full names kept in chart rows (`label` for ticks, `name` for links), cursor + tooltip hint.
- `src/pages/StatisticsPage.tsx`: `useSearchParams` for `tab`, `navigate(showsLink(…))` for drill-down (charts receive an `onDrill(target)` callback — components don't navigate).
- `src/utils/showsLink.ts`: `years`, `rating`, `language`, `network` options; `src/utils/derive.ts`: `ratingBuckets` rounds like `formatRating`; chart helpers return full names.
- Depends on `add-more-shows-filters`. No new dependencies.
- Docs: `CLAUDE.md` (Recharts charts section: tabs controlled + drill-down), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
