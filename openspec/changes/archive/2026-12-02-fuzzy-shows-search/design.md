## Context

After `accent-insensitive-search`, each show's search text = normalized fields joined by `\n`; the query is normalized. `applyFilters` returns the filtered, sorted list; `ShowsPage` renders count + empty state ("Clear filters").

## Goals / Non-Goals

**Goals:** typos in a search with otherwise no result find the show.

**Non-Goals:** changing results when the exact search matches anything; fuzzy suggestions in the dropdown (they already use their own matching); a dependency.

## Decisions

- **Fallback only on zero exact matches** (all other filters applied) — no surprise extra rows, sort semantics untouched in the normal case.
- **Word-level score:** split query and each field into words; a query word matches a field word when it's a prefix (score 0), or `editDistance ≤ 1` for words of length 4–7, `≤ 2` for ≥ 8 (score = distance); words < 4 must match exactly or as prefix. A show matches when every query word matches some word; its score = sum. Ranked by score, then the chosen sort as tie-break.
- **Cost bound:** only runs on the zero-result path; words per show are precomputed lazily in the `getTvIndex` WeakMap (`searchWords`).
- **`applyFilters` returns `{ shows, fuzzy: boolean }`** — `ShowsPage` shows the notice and the live region says "N close matches".

## Risks / Trade-offs

- [Short queries producing noise] → length thresholds above; 1–3 letter words exact/prefix only.
- [Pagination over a re-ranked list] → the fallback list is paged like any other.
