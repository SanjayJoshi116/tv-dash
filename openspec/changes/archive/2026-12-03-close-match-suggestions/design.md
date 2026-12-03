## Context

`closeMatchScore(queryWords, showWords)` (`fuzzy.ts`) scores normalized word lists; Shows uses `getTvIndex(data).searchWords` (all fields). `buildSuggestionIndex` / `suggest` group shows, genres, actors, … with `perGroup` limits; FilterBar and QuickSwitcher render the groups.

## Decisions

- **Name words only** for the suggestion (not actors / keywords): "Did you mean <name>" must point at a name the user plausibly typed. Name word lists built once in `buildSuggestionIndex`.
- **Only when the show group is empty** and the query has ≥ 3 normalized characters (avoid noise on short prefixes).
- **One entry, best score**, ties → library order (CSV order, same as other suggestions).
- **Rendered as a `ShowLink`** (every element that opens a show is one), keyboard-selectable like other options.

## Risks / Trade-offs

- [False friend on a genre / actor query that matches no name] → shown only below the matching groups; harmless.
