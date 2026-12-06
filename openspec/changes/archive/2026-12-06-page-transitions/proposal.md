## Why

Page changes are an instant swap. A short cross-fade, and the show's poster growing into the Show Detail hero, make it clear where the user went — and React Router 7 supports the browser's View Transitions with one option.

## What Changes

- In-app navigations between pages cross-fade using the browser's default View Transition (no custom animation: that needs `::view-transition` CSS, which the inline-styles rule rules out).
- Opening a show from a show card or list row: the card's poster becomes the Show Detail hero poster (shared transition name, set only on the clicked card during the transition).
- Off under reduced motion, in browsers without View Transitions (instant swap, as today), and for URL-only changes on the same page (filters, tabs, search typing).
- Back / Forward replay a page's transition in reverse (React Router's built-in behavior, not configurable).

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `motion-preferences`: page transitions are decorative motion and follow the reduced-motion setting.

## Impact

- `src/routes/useGo.ts` (adds `viewTransition` unless reduced motion), `ShowLink` / nav links (`viewTransition` prop), the poster in show cards / rows + Show Detail hero (`viewTransitionName` inline style via `useViewTransitionState`).
- Interplay with `keep-list-alive` (the kept page hides inside the transition) checked in e2e. Version 0.4.216.
