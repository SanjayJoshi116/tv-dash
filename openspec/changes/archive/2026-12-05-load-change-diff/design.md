## Context

`publish()` calls `reuseRows(fields.data, parsed.rows)`, which builds a TV-ID map of the previous rows and compares each new row field by field (`sameRow`). The diff is a by-product.

## Decisions

- **`reuseRows` returns `{ rows, change }`** where `change: LoadChange = { added: TvId[]; updated: TvId[]; removed: TvId[] }` (removed = previous IDs absent from `next`, one extra pass over the map). `prev.length === 0` → `change: null` (a first load is not a change). Same array returned → empty change. Keeps one pass, no second comparison.
- **Meta field `lastChange: { change: LoadChange; origin: LoadOrigin; at: number } | null`** in `Fields` + `META_FIELD` + `TvMetaValue` (CLAUDE.md: new meta field goes in `META_FIELD`). Replaced on every publish with parsed rows; an unchanged text (`parsed === null`) sets an empty change so the toast can say "No changes". Reset to null on a source choice (a file opened over the site's data is a replacement, not a change).
- **Toast copy** from one helper `describeChange(change)` in `utils/format.ts` using `countLabel` ("2 shows added, 1 updated, 1 removed" / "No changes"). `refresh()` stays `Promise<boolean>`; the caller reads `meta.lastChange` after it resolves `true` (no API change for `refresh`). `LocalRefreshResult` `opened` already carries the result; the toast reads `lastChange` the same way.
- **"New since your last visit"**: decided in the store, not the UI — a publish with origin `network` while `fromCache` was true marks `lastChange.sinceVisit = true`. A small `NewSinceVisitNotice` in `AppLayout` (beside `StaleDataNotice`) renders it with antd `Alert` via the shared pattern (no inline Spin / Alert — reuse the notice component style), names up to 5 shows as `<ShowLink>`s + "and N more" (`showsLink` can't filter by ID list, so no View all). Dismissal is visit-only (component state) — not persisted.
- **Badges**: `ShowCard` gets an optional `mark?: 'new' | 'updated'` prop; pages compute it from `meta.lastChange` when `sinceVisit` (components get data via props). Colors from the theme (`theme` status / accent tokens), never hex.

## Risks / Trade-offs

- [Updated rows the user doesn't care about, e.g. popularity drift] → counted as updated; acceptable (the generator's Refresh All already ignores popularity-only drift when writing).
- [Removed IDs list for a replaced library is huge] → only counts are shown for removed.
- [Meta object churn] → `lastChange` changes only on publish, which already replaces meta (`loadedAt`).

## Notes from apply (0.4.197)

- `sinceVisit` is its own meta field (not a flag on `lastChange`): the notice and the card marks must outlive later refreshes, which replace `lastChange`.
- A replacement is marked by a private `nextIsReplacement` (a user's open, `switchToSiteData`), not by the publish's `extra.source`: a followed file's re-read also passes a source (new `openedAt`) but is a change.
- The re-read's change travels in `OpenFileResult.opened.change` (optional), so `DataSourceButton` needs no stale-prop read; the site refresh toast reads the next `lastChange` after a click (ref flag).
- The site refresh toast is for clicks only; the automatic refresh on tab return stays silent.
- Notice links get their own aria-label ("Gamma: new since your last visit"): `showCards` / `showLinkNamed` in e2e match show cards by a name followed by ", …".
- e2e cases went into `data-cache.spec.ts` with its existing `TWO` / `THREE` CSVs (they change between loads; `TEST_CSV` is fixed).
