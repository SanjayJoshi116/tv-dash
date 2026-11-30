## 1. Color logic

- [x] 1.1 `src/utils/posterColor.ts`: `smallPosterUrl`, `dominantColor(rgba)`, `tintBackground(contentBg, color, textColors)`
- [x] 1.2 Tests: solid color → that color; greyscale / transparent → `null`; saturation weighting beats a larger dull area; `tintBackground` keeps ≥ 4.5:1 for every built-in theme × sweep of 36 hues × 3 lightness (incl. near-black / near-white), returns `null` when impossible; `smallPosterUrl` only rewrites TMDB `w\d+`

## 2. Hook

- [x] 2.1 `src/hooks/usePosterColor.ts`: separate `Image` with `crossOrigin`, canvas sample in `try`, URL-keyed state, session cache, cleanup
- [x] 2.2 jsdom test with stubbed `Image` / canvas: success, `SecurityError` → `null`, `onerror` → `null`, URL change ignores stale result, cache hit skips loading

## 3. Show Detail

- [x] 3.1 Hero background / border from the tint; none for High Contrast / `null`; transition off under reduced motion

## 4. Tests

- [x] 4.1 e2e (`show-detail`): route-serve a known-color PNG with `Access-Control-Allow-Origin: *` as the small poster → hero background differs from `contentBg` and text contrast ≥ 4.5:1 (computed styles); without the CORS header → no tint and poster visible; `BROKEN_POSTER` → no tint; High Contrast (`theme` fixture) → no tint; reduced motion → `transitionDuration` `0s`

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`; browser check with the real CSV in Default Dark / Light / Dracula — 6 real shows × 3 themes all tinted, worst hero text 4.69:1 (Dracula), after the 0.65 hero secondary-text fix
- [x] 5.2 `CLAUDE.md` (Poster fallback section: tint + separate CORS image; Reduced motion list; hooks; Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, version bump
