## Why

Every Show Detail page looks identical apart from its poster. Tinting the hero area with the poster's dominant color gives each show its own atmosphere at almost no cost. The feasibility question from `IDEAS.md` is answered: TMDB's image CDN (`image.tmdb.org`) responds with `Access-Control-Allow-Origin: *`, so the poster can be read by a canvas when loaded with `crossOrigin="anonymous"` (checked 2026-11-25). `IDEAS.md` → Pages P3 ("Poster-tinted hero").

## What Changes

- Show Detail's hero gets a subtle background wash and border in the poster's dominant color, blended into the theme's content background.
- Text on the tinted area keeps the theme's contrast guarantees (≥ 4.5:1 for body text); the tint is weakened until it does, or dropped.
- No tint when there's no poster, the poster can't be read (CORS / network / offline), or the High Contrast theme is active.
- The tint fades in after the color is known; instantly under reduced motion. Colors are cached per poster for the session.

## Capabilities

### New Capabilities
- `poster-tint`: when the hero is tinted, contrast guarantees, fallbacks.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/posterColor.ts` (pure: `dominantColor(pixels)` quantization; `tintBackground(base, color, textColor)` using `utils/color.ts` contrast), `src/hooks/usePosterColor.ts` (loads a small separate `Image` with `crossOrigin`, canvas sample, session cache, abort on URL change).
- `src/pages/ShowDetailPage.tsx` hero styles.
- The visible poster `<img>` stays unchanged (no `crossOrigin`), so a CDN CORS change can never break poster display — only the tint disappears.
- Docs: `CLAUDE.md` (Poster section; Reduced motion list; hooks; Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`.
