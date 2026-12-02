## Why

`activateOnKey` (`utils/a11y.ts`) fires on every `keydown`, so holding Enter repeats the action, and Space fires on press, unlike a native button (activates on release, can be cancelled by moving away). It has no callers right now (show cards became links in v0.4.58), but CLAUDE.md requires it for every clickable non-link, so the next caller should get native-button behavior. Eleventh of 16 changes for `IDEAS.md` → Utils; covers P2 "`activateOnKey` ignores auto-repeat".

## What Changes

- `activateOnKey(fn)` returns `{ onKeyDown, onKeyUp }` to spread onto the element: Enter fires on `keydown` unless `e.repeat`; Space `preventDefault`s on `keydown` (no page scroll) and fires on `keyup`.
- Unit tests in jsdom for repeat, Space-on-release and scroll prevention.
- No current UI uses it, so nothing visible changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/a11y.ts` (+ new `a11y.test.ts`, jsdom).
- `CLAUDE.md` Components rule wording: "spread `activateOnKey(fn)` (`onKeyDown` + `onKeyUp`)".
- Docs: `Claude_History.md` (Key Conventions), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.114.
