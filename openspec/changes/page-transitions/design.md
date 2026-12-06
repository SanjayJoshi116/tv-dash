## Context

React Router 7.18: `<Link viewTransition>`, `navigate(to, { viewTransition: true })` and `useViewTransitionState(to)` (true while a transition to `to` runs) wrap `document.startViewTransition` and fall back when it's missing. App navigation goes through `useGo` and link components (`ShowLink`, `Link` in nav / cross-navigation). `usePrefersReducedMotion()` is the one motion switch.

## Goals / Non-Goals

**Goals:** default cross-fade on page changes; poster morph into the hero; zero CSS files.

**Non-Goals:** custom durations / easings (need `::view-transition-*` pseudo-elements = CSS); transitions inside a page. (Back / Forward: React Router replays an animated navigation in reverse by itself — accepted, not configurable; decided 2026-12-06 after the e2e run.)

## Decisions

1. **Only path changes animate.** `useGo` sets `viewTransition: !reducedMotion && pathChanges(to)`; links get `viewTransition={!reducedMotion}` only where they change page (`ShowLink`, nav items, cross-navigation links to Shows). Search-param-only navigations (`setSearchParams`) never pass it.
2. **Poster morph (revised in 0.4.218):** named at click time. `ShowLink`'s click handler (plain click, motion allowed) clears the name from every `[data-morph]` element and gives `view-transition-name: show-poster` to the clicked link's own poster (`data-morph="card"`); the Show Detail hero carries the name inline (`data-morph="hero"`, keyed by show, so the next show's hero mounts named again). Cards are cleared after each navigation commits. One name per snapshot even when a show appears twice on a page (Dashboard) — a per-show rule (`useViewTransitionState`) would name both and abort the transition. No context subscription per poster.
3. **Reduced motion changes mid-session:** read per navigation (the hook value), not cached.
4. **Inline style typing:** `viewTransitionName` is in `csstype` — no cast. If the installed `csstype` lacks it, a typed `style` helper in `constants/motion.ts`.
5. **Keep-alive interplay:** with `keep-list-alive`, the hidden list goes `display: none` during the update callback; the old snapshot is already taken, so the fade is correct.

## Risks / Trade-offs

- [A transition delays the new page's interactivity ~250 ms (default)] → the browser keeps input on the new DOM after the update callback; nothing waits for `finished` (motion-preferences: no content gated on animation).
- [Poster image not loaded yet on Show Detail → morph to an empty box] → the hero uses the same `src` (cached by the card); acceptable if the image is missing (the morph falls back to the fade).
- [Playwright's Chromium has view transitions; flake risk in e2e] → e2e runs with `reducedMotion: 'reduce'` already for most specs; one spec checks the transition starts (`document.startViewTransition` spy) without timing assertions.
