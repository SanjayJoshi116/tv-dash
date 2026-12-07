## Why

"More like this" ranks shows by shared genres, keywords, creator and network (`similarShows`), then throws the reasons away. The cards show only poster, name and rating, so the user can't tell why a show is there or whether it's one still to watch.

## What Changes

- Each suggestion shows one short line of why it's similar, at most two reasons in a fixed order: "Same creator", "N shared genres", "N shared keywords", "Same network" (e.g. "Same creator · 2 shared genres")
- A "Not started" mark on suggestions the user hasn't begun, so the section also helps pick what to watch next
- The reason and the mark are part of each suggestion's accessible name
- Ranking and tie-breaks unchanged

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `similar-shows`: "Suggestions open like other shows" now also lists the reason line and the Not started mark (MODIFIED); new requirement "Suggestions say why"

## Impact

- `src/utils/derive.ts`: `similarShows` returns `{ show, reasons }` per suggestion (its only caller is Show Detail) + `derive.test.ts` cases
- `src/pages/ShowDetailPage.tsx` "More like this" cards (one secondary line, a tag); `showDetail` skeleton checked
- e2e `show-detail.spec.ts` More like this case on `TEST_CSV`
