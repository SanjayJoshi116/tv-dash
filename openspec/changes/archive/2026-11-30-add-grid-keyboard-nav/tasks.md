## 1. Logic

- [x] 1.1 `src/utils/gridNav.ts`: `nextIndex`
- [x] 1.2 Tests: each key in the middle, edges (no wrap), partial last row (Down from above a missing cell stays; End clamps), ctrl Home / End, unknown key → `null`, single card

## 2. Components

- [x] 2.1 `ShowCard.tsx`: `tabIndex` prop + forwarded ref + `onFocus` callback (memo preserved — stable callback from the grid)
- [x] 2.2 `ShowGrid.tsx`: `activeIndex` keyed by list identity, roving `tabIndex`, `onKeyDown` with `preventDefault`, group label + hidden hint

## 3. Tests

- [x] 3.1 e2e (`shows`): one Tab stop (Tab from first card goes to pagination); Right / Down with known column count at 1280px; edges don't wrap; Ctrl+End → last card; return focus to 7th card; new filter → first card; Enter opens; arrows don't scroll `Content`; `g s` etc. unaffected; form-field / a11y ids unchanged

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (Keyboard shortcuts: grid arrows in `ShowGrid`'s `onKeyDown`; Clickable elements note on roving tabindex; Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, README, version bump
