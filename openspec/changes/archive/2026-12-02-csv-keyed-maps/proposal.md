## Why

CSV-keyed counters still use `Object.create(null)` records read with `lookup()` (`milestones.ts`, the deletion counter in `personal.ts`, any derive leftovers). A `Map` has no prototype problem by construction, so the "never index a plain object with a CSV string" rule needs no helper there. Last of 16 changes for `IDEAS.md` → Utils; covers P3 "`lookup` → `Map`". Builds on `count-by-helper` / `single-pass-summary`, which already moved the distributions to `Map`s.

## What Changes

- Every runtime map keyed by CSV text becomes a `Map` (`milestones.ts` counts, `personal.ts` `deletions`, remaining `derive.ts` totals such as `topGenreByWatchTime` / `completionByGenre`).
- `lookup()` stays only for static config objects (`GENRE_COLORS`, `STATUS_TEXT`, hotkey binding tables) and persisted JSON records (personal marks / notes keyed by TV ID — their stored shape is a plain object and stays one).
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/milestones.ts`, `src/utils/personal.ts`, `src/utils/derive.ts` (+ tests with `constructor` / `__proto__` keys); `src/utils/lookup.ts` comment.
- `CLAUDE.md` Shared helpers rule: "CSV-keyed runtime maps are `Map`s; `lookup()` only for static config and persisted records".
- Docs: `Claude_History.md` (Key Conventions), `IDEAS.md` (Utils section then has no open ideas), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.119.
