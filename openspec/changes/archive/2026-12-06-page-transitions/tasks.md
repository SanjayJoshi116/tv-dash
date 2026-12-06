## 1. Navigation

- [x] 1.1 `useGo`: `viewTransition` for path changes unless reduced motion; test
- [x] 1.2 `ShowLink`, nav items, cross-navigation links: `viewTransition={!reducedMotion}` where the page changes

## 2. Poster morph

- [x] 2.1 Card / row poster: `viewTransitionName` while `useViewTransitionState(showPath(id))`; Show Detail hero name; DOM test (one name at a time)

## 3. Verify & docs

- [x] 3.1 lint, `tsc -b`, the touched files' tests; e2e `motion` / `show-detail` (spy: a transition starts on a card click, none under reduced motion or for a filter change) — verified 2026-12-06 (0.4.218 targeted unit + e2e incl. `e2e:subpath`; 0.4.219 rerun, lint + `tsc -b` green after the `KeptPage.tsx` lint fix)
- [x] 3.2 README (if user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated"; README (motion line); `docs/IDEAS.md` (remove P2 "Page transitions"); version 0.4.216
