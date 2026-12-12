## Context

The 0.4.241 rules live in: `importedBackupTime` (`utils/personal.ts`, unit-tested), `PICKER_BUDGET_OPTIONS_NARROW` (`constants/labels.ts`, chosen in `WatchPicker` from `useBreakpoints().xs`), `StatCard compact={narrow}` in `DashboardPage` (compact adds a `title` with the full value on the value block), and the `ShowCard` rating wrapper `<span className="show-card-rating">` with `position: absolute; top: 8; right: 8`. Phone width in tests: `stubMatchMedia` (`hooks/matchMedia.fixture`) + `resetBreakpointStores()` (CLAUDE.md).

## Goals / Non-Goals

**Goals:** each rule held by a spec and a fast unit test that fails if it's undone; the badge bug's cause fenced by lint.

**Non-Goals:** visual regression in CI (dropped in the 2026-12-12 feasibility pass); re-testing the import rule (already unit-tested); pixel measurement in jsdom.

## Decisions

- **ADDED requirements, not MODIFIED.** Each rule is its own behavior; adding a requirement avoids copying and re-validating the full "Time budget", "Export, import and delete" and tile-set texts.
- **Compact tiles observed through the hover title**, not a style value or a test-only attribute: the `title` with the full value is the user-visible part of the compact form and exists only when compact. Desktop case: no such `title`.
- **Badge position observed as the wrapper's inline style** (`position: absolute`, `top` and `right` set) around the rating text. jsdom has no layout, but the bug was exactly a dropped style, so checking the style catches it.
- **Lint fence selector:** `JSXOpeningElement[name.name='Badge']:has(JSXAttribute[name.name='count'] > JSXExpressionContainer > JSXElement):has(JSXAttribute[name.name='style'])`, with a message pointing at the wrapper pattern. The current `Badge`s (`FilterBar`, `StatsScopeBar`) pass a number `count` and no `style`, so nothing is flagged today. Verify the fence fires on a sample (an `eslint` run on a scratch file or the existing lint-rule test, if there is one).

## Risks / Trade-offs

- [`ShowCard` needs data / theme / router context] → reuse `utils/series.fixture.ts` (shows), `context/personal.fixture.tsx` and `hooks/matchMedia.fixture.ts`; no new fakes (CLAUDE.md).
- [esquery `:has` support in the installed ESLint] → it's supported by ESLint 9's selector engine; if the run says otherwise, fall back to a selector on the `style` attribute with a `count` sibling.
