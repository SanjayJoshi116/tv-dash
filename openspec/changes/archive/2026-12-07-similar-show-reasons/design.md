## Context

`similarShows(target, data, n = 6)` (`utils/derive.ts`) scores `W.genres·jaccard(genres) + W.keywords·jaccard(keywords) + creator 0.5 + network 0.25`, sorts by score, rating, recency, and returns `TvData`. Its only caller is `ShowDetailPage` (memo `similar`), which renders a `ShowLink` card per show (poster, name, star + rating), `ariaLabel = showAccessibleName(s)`. Progress state comes from `getTvIndex(data).view(s).progressState`.

## Goals / Non-Goals

**Goals:** keep the facts the score already computes and show them; same ranking.

**Non-Goals:** naming the shared genres / creator (the line stays short; the detail page shows them); re-weighting; a tie-break change (scores are floats).

## Decisions

- **Return shape:** `similarShows` returns `readonly SimilarShow[]` with `SimilarShow = { show: TvSeries; reasons: SimilarityReasons }`, `SimilarityReasons = { creator: boolean; genres: number; keywords: number; network: boolean }` (counts of shared distinct values). Computed in the same loop (the jaccard helper returns the shared count it already has). Changing the one function (vs a second `similarityReasons(a, b)` recomputing per card) keeps one source of truth; only one caller to update.
- **Label:** `similarReasonLabel(reasons)` in `utils/derive.ts`: the fixed order creator → genres → keywords → network, first two that apply, `countLabel(n, ['shared genre', 'shared genres'])`, joined `' · '`. Fixed order (vs by score contribution) is predictable and testable; creator first because it's the most specific.
- **Card:** a secondary `Text` (`FONT.caption`, ellipsis) under the rating; "Not started" as a small `Tag` (padding longhands) only for `progressState === 'notStarted'`. `ariaLabel = [showAccessibleName(s), reason, notStarted && 'not started'].filter(Boolean).join(', ')`.
- **Skeleton:** the card grows by one caption line; update `ShowDetailSkeleton`'s More-like-this placeholders if their height differs.

## Risks / Trade-offs

- [Every similar show has at least one reason] → guaranteed: `score > 0` requires one; a test pins that `reasons` is never all-empty.
- [Narrow cards (xs = 2 per row) truncate the line] → ellipsis with the full text in the accessible name.
