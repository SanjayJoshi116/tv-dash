## Context

`DashboardPage` computes `topShow` (`topByWatchTime(data, 1)`), `topRated` (`maxBy` rating) and `newestShow` (`maxBy` first-air year, `isUnairedStatus` excluded) and passes them to `Highlights`, which holds a three-row array (label, icon, series, detail) and renders `ShowRowCard`s with `ariaLabel = "<label>: <name…>"` or a "No data" card. `TvSeries` has `totalEpisodes`, `episodeRuntime` (nullable), `voteAverage` (nullable), `voteCount`, `popularity`. `utils/hash.ts` has an FNV-1a over strings (`hashWarnings`, persisted: its output must not change). `exportFileName` formats a local `YYYY-MM-DD` inline.

## Goals / Non-Goals

**Goals:** deterministic per-day rotation, pure and unit-tested; no new dependency, no setting.

**Non-Goals:** a "pin my highlights" setting; changing at midnight on an open page (the choice is made when the Dashboard renders its data; a reload or the next visit picks the new day); more than three cards.

## Decisions

- **Candidate table** `HIGHLIGHT_CANDIDATES` in `pages/dashboard/highlights.ts` (pure, like `sections.ts`): `{ id, label, icon, pick(data) → TvSeries | undefined, detail }`; icon / detail stay in `Highlights.tsx` keyed by `id` so the module has no React. Each `pick` owns its filter (Newest Release keeps `isUnairedStatus`; Hidden Gem `voteAverage ≥ 8 && voteCount ≥ 50`, min `popularity` via `compareAscNullsLast`). Ties: first in row order, as `maxBy` today.
- **Daily choice** `chooseHighlights(data, dayKey)`: rank candidates by `fnv1a(\`${dayKey}|${id}\`)`; walk the ranking taking candidates that have a show not already taken, until three; if fewer than three, fill with the remaining (show-less or duplicate) in rank order; return in table order. Hash ranking (vs a seeded PRNG) needs no state and gives every candidate days at the top. The "over a week" scenario is pinned by a unit test over 7 consecutive dates on a fixture where all six have distinct shows.
- **`fnv1a(text): number`** extracted in `utils/hash.ts`; `hashWarnings` = `fnv1a(list.join('\n'))` to hex, output byte-identical (existing tests pin it).
- **`localDayKey(date)`** in `utils/format.ts` (local `YYYY-MM-DD`); `exportFileName` uses it. `DashboardPage` reads `new Date()` once per data change (`useMemo` on `data`), so e2e and the screenshots control it with Playwright's clock.
- **e2e:** the existing Highlights cases fix the clock to a date the unit test pins to give Most Watched / Top Rated / Newest Release on `TEST_CSV`'s shape, so their assertions keep working; one new case checks another pinned date shows a different set.

## Risks / Trade-offs

- [The classic three are not always visible] → intended; Statistics still has every ranking.
- [Hidden Gem thresholds suit TMDB data, not every library] → no show → not chosen while others exist.
- [Same-day choice depends on the local timezone] → "the same in every tab" holds on one machine; that's the promise.
