## Context

`DashboardPage` builds Continue Watching with `continueWatching(toWatch, order, sectionLimit('continue'))` (dropped shows already out of `toWatch`) and passes the sliced list to `ContinueWatching`, which renders `ShowRowCard`s (name, Returning tag, progress, `eps · % · time left`). `TvSeries.lastWatched` and `lastEpisodeAirDate` are `IsoDate | null` (`YYYY-MM-DD`). The demo library dates every row's Last Watched for the 40 most recent rows and keeps last episodes ≤ `DEMO_TODAY`.

## Goals / Non-Goals

**Goals:** explain a re-opened show at a glance, using only existing columns and the null rule.

**Non-Goals:** a separate section or Dashboard filter; counting the new episodes (no per-episode dates); Shows-page badges or a filter (could reuse `hasNewEpisodes` later).

## Decisions

- **`hasNewEpisodes(s)` in `utils/progress.ts`**: `s.lastWatched != null && s.lastEpisodeAirDate != null && s.lastEpisodeAirDate > s.lastWatched`. ISO dates compare correctly as strings; same day = not new (the user may have watched it that day). Not limited to in-progress there (the caller already is); the section only ever shows in-progress shows.
- **Count over the unsliced list:** `DashboardPage` memoizes `inProgress(toWatch).filter(hasNewEpisodes).length` (the same pool `continueWatching` draws from) and passes `newCount`; header text `countLabel`-based: "· {n} with new episodes" as secondary text after the title, so it wraps with the existing header flex row.
- **Tag:** an antd `Tag` next to the Returning tag, color from a semantic helper in `constants/colors.ts` (e.g. the Returning / info tone, or `theme.token.colorPrimary` via the tag's `color`); padding longhands. `ariaLabel = showAccessibleName(series) + ', new episodes'` (a `countLabel`-free fixed phrase in `constants/labels.ts`).
- **Demo:** pick one in-progress anchor (or generated show) and set Last Watched before its last episode; pin in `demoLibrary.test.ts` (≥ 1 in-progress row with new episodes). Keeps byte-stable output per seed.

## Risks / Trade-offs

- [Almost no real rows have Last Watched (1 / 161)] → the feature is silent until the generator stamps more; the demo shows it meanwhile.
- [A show re-watched from the start would be marked if the last episode aired after the last stamp] → acceptable: it does have episodes aired since the user last watched.
- [Demo generator change shifts seeded output] → the demo tests pin properties, not bytes; screenshots retaken.
