## Context

antd Tag presets: magenta, red, volcano, orange, gold, lime, green, cyan, blue, geekblue, purple (11) + `default`. 16 TV genres, so rare ones share. Status tags use green (Returning), default (Ended), red (Canceled), blue (In Production), purple (Planned), orange (Pilot). Real CSV counts: Drama 85 · Sci-Fi & Fantasy 73 · Action & Adventure 72 · Animation 56 · Comedy 48 · Crime 26 · Mystery 19 · Documentary 4 · Family 4 · Kids 2 · War & Politics 1 · Reality 1.

## Goals / Non-Goals

**Goals:** every TV genre colored; the 9 common ones distinct; no red / green genres; compile-time completeness.
**Non-Goals:** icons (`genre-icons`), the cross-palette collision test (`palette-collision-check`), changing the data type's runtime shape.

## Decisions

- **Mapping** (keeps today's color where the genre exists, so the look barely moves):

  | Genre | Tag | Note |
  |---|---|---|
  | Drama | blue | unchanged |
  | Sci-Fi & Fantasy | geekblue | unchanged |
  | Action & Adventure | orange | was red (= Canceled); volcano in the first apply, too close to red (code review) |
  | Animation | purple | unchanged |
  | Comedy | gold | unchanged |
  | Crime | magenta | new |
  | Mystery | cyan | unchanged |
  | Documentary · News · Reality · Talk | lime | factual group shares |
  | Family · Kids | volcano | family group shares (rare, so the reddish preset goes here) |
  | War & Politics · Western | orange | rare, share with Action |
  | Soap | magenta | rare, shares with Crime |

  Purple (Planned) / orange (Pilot) / blue (In Production) overlap only with rare statuses (unavoidable with presets: 11 − 5 status colors < 9 common genres); `palette-collision-check` decides whether that matters.
- **Types:** `KNOWN_GENRES` is a `const` tuple in `types/series.ts` (data module stays free of UI imports); the color table is `{ … } as const satisfies Record<TvGenre, string>` in `colors.ts`, read through `lookup()` (own-key; CSV text never indexes a plain object directly).
- **`genres: (TvGenre | (string & {}))[]`** — parser unchanged (it already keeps any string); only the type gains autocomplete.

## Risks / Trade-offs

- [TMDB renames a genre] → falls back to neutral, same as today; the list is one line to update.
- [Shared colors among rare genres] → acceptable: they rarely co-occur; the text is always shown.
