## Context

`activateOnKey = fn => e => { if (Enter || ' ') { preventDefault; fn() } }` — a single `onKeyDown` handler. `grep activateOnKey src` finds no callers.

## Decisions

- **Return an object of two handlers** — Space-on-release needs `keyup`; a spread (`{...activateOnKey(open)}`) keeps call sites one token.
- **Enter:** `keydown`, skip `e.repeat` (native buttons repeat Enter, but a repeated "open" is never wanted here).
- **Space:** `keydown` → `preventDefault` (stops scrolling) and remember "armed"; `keyup` with armed → fire. Armed flag lives in a closure per `activateOnKey` call; a `keydown` elsewhere / blur isn't tracked (keyup lands on the focused element, so moving focus away cancels naturally).
- **Screen readers:** NVDA / JAWS / VoiceOver send a click for `role="button"` in browse mode, not keys — unaffected. Recorded; no manual check possible in CI.
- **Keep it** despite zero callers: the rule points at it, and deleting it would just invite raw `onKeyDown` code later.
- **Armed Space per element (found while applying):** a closure flag would be lost when the caller re-renders between press and release (new handlers each render); the flag lives in a module `WeakSet` keyed by `e.currentTarget` instead.

## Risks / Trade-offs

- [A handler object created per render] → as today (the old version also returned a new function per call).
