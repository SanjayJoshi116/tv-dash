## Context

`TvSeries` has `genres`, `keywords`, `creators`, `networks` (string arrays from the CSV). Show Detail re-renders in place across `/shows/1 → /shows/2` (same instance, never key by pathname). `PosterThumb` handles missing / broken posters. Clickable cards use `activateOnKey` + `role="button"` (or `showLinkProps` after `single-route-table`) and `prefetchShowDetail`.

## Goals / Non-Goals

**Goals:** explainable, deterministic score; pure + tested; cheap.

**Non-Goals:** TMDB recommendations API (no backend, no key in the browser); overview text similarity; showing a "why" per suggestion (possible later: the shared genre / creator).

## Decisions

- **Score:** `jaccard(genres) + jaccard(keywords) + 0.5·[shared creator] + 0.25·[shared network]`. Jaccard keeps long keyword lists from dominating; separate terms so a show with no keywords still matches on genres. Creator bonus > network because a creator is a stronger signal than a broadcaster. Score 0 → excluded. Alternative: TF-IDF over keywords — overkill for ~160 rows, harder to test.
- **Comparison is case-sensitive exact strings** (TMDB names are canonical); sets built once per call.
- **Signature:** `similarShows(target, data, n = 6): TvSeries[]` in `derive.ts`; tie-break rating via `compareDescNullsLast`, then index in `data` descending (later row = more recent). Uses `Set` lookups; never indexes plain objects with CSV strings.
- **UI:** a `Card title="More like this"` row after Actors / Keywords; responsive grid of compact items (thumb 48×72 + name + `formatRating`) — 6 across `xl`, 3 `md`, 2 `xs`. Memoized on `[series, data]`.

## Risks / Trade-offs

- [Genre-only matches flood a small library] → minimum: a candidate needs score > 0; with 6 slots and tie-break by rating the list stays useful. Revisit thresholds with the real CSV in the browser check.
- [Weights are arbitrary] → documented constants (`SIMILARITY_WEIGHTS`) and fixtures pinning relative order, not absolute scores.
