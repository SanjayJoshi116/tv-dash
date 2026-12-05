## Context

Background replacements reach `publish()` from three places: `resource.onLoaded` (via `refresh`, origin `network`), `refreshLocal` → `openFile` (origin `local`), and the check after `startSite`'s instant start (also `onLoaded`). `saveSiteCopy` runs right after `publish` in `onLoaded`.

## Decisions

- **`shouldHold(prev, next)`** pure helper in `src/utils/shrinkGuard.ts`: `prev.rows ≥ 10 && (prev − next ≥ max(10, 0.3·prev))` or `nextSkipped − prevSkipped ≥ 10`. Thresholds as named constants. Pure, unit- and property-tested.
- **Hold instead of publish**: for background origins only (`refresh` via resource, `refreshLocal`), the store stores `{ parsed, origin, at, timing, text?, validators? }` in a private `held` slot and sets meta `pendingReplace: { name, current, next }`. `openFile` gets an internal `background` flag (only `refreshLocal` sets it), so a user's own open is never guarded.
- **`acceptPending()`** publishes the held result (and `saveSiteCopy` for site) — under the same epoch check as any step; **`rejectPending()`** drops it and remembers the held text's hash (site: ETag / length+hash; local: `lastModified`) so the same text isn't asked again this visit. Both are meta actions.
- **Superseded**: a source choice clears `held` (it belongs to the old epoch); a newer background result replaces it.
- **Resource**: `onLoaded` receives the result; the store decides to hold. The resource's current text / validators are left as they are (next refresh still uses validators → a 304 keeps the hold as is).
- **UI**: `ReplaceConfirmNotice` in `AppLayout` with Load / Keep current; copy via `countLabel`.

## Risks / Trade-offs

- [User really deleted many shows] → one click "Load anyway"; thresholds generous.
- [Held text in memory] → only one held result, dropped on answer or source choice.

## Notes from apply (0.4.198)

- No new `background` flag was needed: `store-race-model-tests` (0.4.196) had already added `openFileAs(file, handle, background)`.
- `openFileAs` was split: the post-parse half is `commitOpen(file, handle, parsed, timing, background)`, so accepting a held re-read publishes through the same path. The site path likewise got `commitSite(loaded)`.
- Rejecting a held site text calls `resource.forget()`: the resource had already taken the declined text (and its validators) as current, so a later 304 would otherwise "confirm" it. The next refresh is unconditional; a text equal to the declined one is ignored.
- A held re-read returns `OpenFileResult` `status: 'held'` (exhaustive switches updated; nothing announced — the notice asks).
- The e2e case builds a 20-show library with `row()` in `data-cache.spec.ts` (like its `TWO` / `THREE`): `TEST_CSV` has too few shows to lose 10.
