## 1. Helpers

- [x] 1.1 `mixColors(a, b, t)` in `src/utils/color.ts` + `color.test.ts` cases (endpoints, midpoint, invalid hex)
- [x] 1.2 `posterInitials(name, max)` in `src/utils/format.ts` + tests (two words, leading article, single word, `max` 1, accented / CJK first grapheme, blank name via `showName`)
- [x] 1.3 Placeholder colors helper (tint from the first known genre via `paletteAt` + `KNOWN_GENRES` index, gradient stops, initials color) + a `colors.test.ts` floor: initials ≥ 3:1 against both stops for every built-in theme × chart color

## 2. Component

- [x] 2.1 `PosterPlaceholder` (`src/components/`, `data-poster-placeholder`); `PosterThumb.tsx` uses it: initials placeholder (gradient, `aria-hidden` letters, size from `iconSize`, 1 letter below 14), same box / radius / `data-morph`; null and failed URL both use it
- [x] 2.2 Show Detail hero (`ShowDetailPage.tsx` ~345): the camera icon → `PosterPlaceholder`; the hero skeleton unchanged (same box)
- [x] 2.3 Fade-in on load via `usePrefersReducedMotion()` + `transition(MOTION.x, …)`; `img.complete` check in a ref callback; `decoding="async"`
- [x] 2.4 `PosterThumb` jsdom test: placeholder initials for null URL and after `error`; no fade style under reduced motion; cached (`complete`) image visible

## 3. Check

- [x] 3.1 Look in dev over `?data=demo` in Default Dark, Default Light and High Contrast: grid, table, Dashboard rows, Quick switcher, picker
- [x] 3.2 e2e: `fallbackIcon` in `e2e/fixtures.ts` → `[data-poster-placeholder]` (rename to `posterPlaceholder`; 5 uses in `dashboard.spec` / `show-detail.spec`, incl. the `BROKEN_POSTER` cases)
- [x] 3.3 Verify (targeted): `color.test.ts`, `format.test.ts`, `colors.test.ts`, `PosterThumb` test, e2e specs that reach posters (`dashboard`, `shows`, `show-detail`, `quick-switcher`, `reduced-motion`); lint, `tsc -b`, format check

## 4. Docs & ship

- [x] 4.1 `npm run screenshots`; review the six images by eye
- [x] 4.2 README (feature line / screenshots), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md`, `docs/IDEAS.md` (remove `src/components/` P3 "A poster fallback that looks finished"; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
