## Context

Playwright's `expect(locator)` assertions retry; raw reads (`evaluateAll`, `allTextContents`, `boundingBox`) don't. Recorders are `page.addInitScript` observers writing to `window` arrays.

## Goals / Non-Goals

**Goals:** no one-shot DOM reads in specs; one recorder implementation.
**Non-Goals:** changing timeouts (`ci-flake-visibility`), app changes.

## Decisions

- **Stable = two equal consecutive non-empty reads** inside `expect.poll` (default expect timeout), so a list still rendering isn't accepted half-way.
- **Recorder by name:** `recordOnMutation` registers an init script that runs `read()` (serialized function) on every mutation of `document` and pushes changed values to `window.__tvdashRecord[name]`; `recorded()` returns the array. Same pattern as `markNoReload` / `holdRoute`.
- **Lint guard:** an ESLint `no-restricted-syntax` rule in the e2e block flags `.evaluateAll(` / `.allTextContents(` / `.boundingBox(` outside `fixtures.ts` (depends on `e2e-typecheck-lint`).

## Risks / Trade-offs

- [A legitimately empty list never stabilizes] → helpers take `{ allowEmpty: true }` for the empty-state assertions.
