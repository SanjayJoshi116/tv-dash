## Why

Highlights always shows Most Watched, Top Rated and Newest Release. A library changes slowly, so the top of the Dashboard looks the same for weeks. A larger set of candidate highlights, with three picked each day, gives the page something new without random churn while it's being used.

## What Changes

- Six candidate highlights: Most Watched, Top Rated, Newest Release (as today) plus Longest (most total runtime), Most Episodes, and Hidden Gem (highly rated, well-voted, least popular)
- Three are shown per local calendar day, chosen by the date: the same three all day and in every tab, different on other days; shown in the table's fixed order
- A candidate with no show (e.g. nothing watched yet, no runtimes known) is never picked while enough others have one; the three show three different shows when possible
- Each candidate keeps its own rule (Newest Release still skips Planned / Pilot shows)
- Cards, links and accessible names keep today's shape ("Top Rated: <show>"); the skeleton is unchanged (three cards)

## Capabilities

### New Capabilities

- `dashboard-highlights`: what the Highlights section shows and how its three highlights are chosen

### Modified Capabilities

_None._

## Impact

- New pure `src/pages/dashboard/highlights.ts` (candidate table + daily choice) + test; `Highlights.tsx` renders the chosen rows; `DashboardPage.tsx` passes `data` instead of three shows
- `src/utils/hash.ts`: a shared FNV-1a number helper (`hashWarnings` output unchanged); `src/utils/format.ts`: `localDayKey(date)` (also used by `exportFileName`)
- e2e `dashboard.spec.ts` Highlights cases fix the clock to a pinned day; README screenshots (fixed clock) stay deterministic, retaken once
