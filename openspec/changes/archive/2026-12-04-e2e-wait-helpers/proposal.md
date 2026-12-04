## Why

`locator.evaluateAll` / `allTextContents` / `boundingBox()` read the DOM once without retrying, so a read right after `goto` can see an empty list or a missing box (the 0.4.77 My rating sort test, the flaky `skeletons` layout-shift check in BUG_BACKLOG). Three specs also each install their own `MutationObserver` recorder. 4 of 23 changes for `IDEAS.md` → Outside `src/`; covers P2 "e2e list reads that wait" and P2 "e2e DOM-change recorder helper".

## What Changes

- `e2e/fixtures.ts`: `showCardOrder` / `showCardNames` (and a generic `stableList(locator, read)`) wait with `expect.poll` for a non-empty list that is the same on two consecutive reads; a `stableBox(locator)` waits for a non-null, unchanged bounding box.
- Every one-shot list / box read in the specs moves to these helpers.
- `recordOnMutation(page, name, read)` + `recorded(page, name)` in `fixtures.ts` replace the three hand-written `MutationObserver` init scripts (`data-source` progress texts, `skeletons` grid columns, `navigation` progress bar).
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `e2e/fixtures.ts`, `e2e/data-source*.spec.ts`, `e2e/skeletons.spec.ts`, `e2e/navigation.spec.ts`, `e2e/personal.spec.ts`, other specs with one-shot reads; `BUG_BACKLOG.md` (flaky skeleton check), `Claude_History.md` (E2E helpers).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "e2e list reads that wait"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.167 (`package.json` → the CLAUDE.md lock-file command)
